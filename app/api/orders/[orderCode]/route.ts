import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, isSupabaseConfigured, getWhatsAppBusinessNumber } from "@/lib/supabase-server";
import { readLocalDemoStore } from "@/lib/local-demo-store";
import { buildWhatsAppUrl, formatINR } from "@/lib/format";

export async function GET(
  _req: NextRequest,
  { params }: { params: { orderCode: string } }
) {
  if (!isSupabaseConfigured()) {
    const order = readLocalDemoStore().orders.find(
      (o) => o.order_code === params.orderCode
    );
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order, items: order.items ?? [] });
  }

  const sb = getSupabaseServer();
  const { data: order, error } = await sb
    .from("orders")
    .select("*")
    .eq("order_code", params.orderCode)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const { data: items } = await sb
    .from("order_items")
    .select("*")
    .eq("order_id", order.id);

  return NextResponse.json({ order, items: items ?? [] });
}

export async function POST(
  _req: NextRequest,
  { params }: { params: { orderCode: string } }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const sb = getSupabaseServer();
  const { data: order } = await sb
    .from("orders")
    .select("*")
    .eq("order_code", params.orderCode)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const { data: items } = await sb
    .from("order_items")
    .select("*")
    .eq("order_id", order.id);

  await sb
    .from("orders")
    .update({ whatsapp_clicked: true })
    .eq("id", order.id);

  const whatsappNumber = await getWhatsAppBusinessNumber();
  if (!whatsappNumber) {
    return NextResponse.json(
      { error: "WhatsApp business number is not configured in Admin Settings." },
      { status: 400 }
    );
  }

  const productLines = (items ?? [])
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.product_name}\n   Product Code: ${item.product_sku || "N/A"}\n   Size: ${item.size || "-"}\n   Colour: ${item.color_name || "-"}\n   Quantity: ${item.quantity}\n   Price: ${formatINR(item.unit_price)}`
    )
    .join("\n\n");

  const addressBlock =
    order.delivery_method === "store_pickup"
      ? "Store Pickup (THE VOTEX MEN Flagship Studio)"
      : `${order.house_name}, ${order.street}\n${order.district}, ${order.state} - ${order.pin_code}${
          order.delivery_instructions ? `\nNote: ${order.delivery_instructions}` : ""
        }`;

  const message = `Hello THE VOTEX MEN,

I would like to place my order.

Order ID: ${order.order_code}

Customer Name: ${order.customer_name}
Mobile: ${order.customer_mobile}

Products:
${productLines}

Subtotal: ${formatINR(order.subtotal)}
Delivery Charge: ${formatINR(order.delivery_charge)}
Discount: ${formatINR(order.discount_amount)}
Total: ${formatINR(order.total_amount)}

Payment: Cash on Delivery

Delivery Address:
${addressBlock}

Please confirm my order.

Thank you!`;

  return NextResponse.json({ url: buildWhatsAppUrl(whatsappNumber, message) });
}
