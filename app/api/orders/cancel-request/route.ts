import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, isSupabaseConfigured, getWhatsAppBusinessNumber } from "@/lib/supabase-server";
import { buildWhatsAppUrl, sanitizePhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`cancel:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const { orderCode, mobile, reason, items } = await req.json();
    const cleanCode = String(orderCode ?? "").trim().toUpperCase();
    const cleanMobile = sanitizePhone(String(mobile ?? ""));
    const cleanReason = String(reason ?? "").trim();

    if (!cleanCode || cleanMobile.length < 10 || !cleanReason) {
      return NextResponse.json(
        { error: "Order ID, Mobile Number, and Cancellation Reason are required." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Select at least one product to cancel." },
        { status: 400 }
      );
    }

    const sb = getSupabaseServer();
    const { data: order } = await sb
      .from("orders")
      .select("*")
      .ilike("order_code", cleanCode)
      .maybeSingle();

    if (!order || sanitizePhone(String(order.customer_mobile ?? "")) !== cleanMobile) {
      return NextResponse.json({ error: "Order verification failed." }, { status: 404 });
    }

    if (["DELIVERED", "CANCELLED", "REJECTED"].includes(order.status)) {
      return NextResponse.json(
        { error: `Orders in status "${order.status}" cannot be cancelled.` },
        { status: 400 }
      );
    }

    const { data: orderItems } = await sb
      .from("order_items")
      .select("*")
      .eq("order_id", order.id);

    const itemMap = new Map<string, Record<string, unknown>>();
    (orderItems ?? []).forEach((oi) => itemMap.set(String(oi.id), oi));

    const cancelItems: {
      order_item_id: string;
      product_name: string;
      product_sku: string;
      size: string;
      color_name: string;
      quantity: number;
    }[] = [];

    for (const reqItem of items) {
      const oi = itemMap.get(String(reqItem.orderItemId));
      if (!oi) continue;
      const availableToCancel = Math.max(
        0,
        Number(oi.quantity) - Number(oi.cancelled_quantity ?? 0)
      );
      const qty = Math.min(availableToCancel, Math.max(1, Number(reqItem.quantity ?? 1)));
      if (qty > 0) {
        cancelItems.push({
          order_item_id: String(oi.id),
          product_name: String(oi.product_name),
          product_sku: String(oi.product_sku ?? ""),
          size: String(oi.size ?? ""),
          color_name: String(oi.color_name ?? ""),
          quantity: qty,
        });
      }
    }

    if (cancelItems.length === 0) {
      return NextResponse.json(
        { error: "No eligible items available to cancel." },
        { status: 400 }
      );
    }

    // Create cancellation request using ORIGINAL checkout customer_name
    const { error: reqErr } = await sb.from("cancellation_requests").insert({
      order_id: order.id,
      order_code: order.order_code,
      customer_name: order.customer_name,
      customer_mobile: order.customer_mobile,
      reason: cleanReason,
      items_json: cancelItems,
      status: "pending",
      stock_restored: false,
    });

    if (reqErr) {
      return NextResponse.json({ error: reqErr.message }, { status: 500 });
    }

    if (order.status !== "CANCELLATION REQUESTED") {
      await sb
        .from("orders")
        .update({ status: "CANCELLATION REQUESTED" })
        .eq("id", order.id);

      await sb.from("order_status_history").insert({
        order_id: order.id,
        previous_status: order.status,
        new_status: "CANCELLATION REQUESTED",
        changed_by: "customer",
        note: `Cancellation requested: ${cleanReason}`,
      });
    }

    await sb.from("admin_notifications").insert({
      type: "cancellation_request",
      title: `Cancellation Request · ${order.order_code}`,
      message: `${order.customer_name} requested cancellation (${cancelItems.length} item(s)).`,
      reference_id: order.id,
    });

    const whatsappNumber = await getWhatsAppBusinessNumber();
    const detailsText = cancelItems
      .map(
        (ci) =>
          `Product: ${ci.product_name}\nProduct Code: ${ci.product_sku || "N/A"}\nSize: ${ci.size || "-"}\nColour: ${ci.color_name || "-"}\nQuantity: ${ci.quantity}`
      )
      .join("\n\n");

    const message = `Hello THE VOTEX MEN,

I would like to request cancellation of my order.

Customer Name: ${order.customer_name}

Order ID: ${order.order_code}

Cancellation Details:

${detailsText}

Cancellation Reason: ${cleanReason}

Please review my cancellation request.

Thank you.`;

    const whatsappUrl = whatsappNumber
      ? buildWhatsAppUrl(whatsappNumber, message)
      : null;

    return NextResponse.json({ ok: true, whatsappUrl });
  } catch {
    return NextResponse.json(
      { error: "Failed to submit cancellation request" },
      { status: 500 }
    );
  }
}
