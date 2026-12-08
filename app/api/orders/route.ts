import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, isSupabaseConfigured, getPublicSettings } from "@/lib/supabase-server";
import { readLocalDemoStore, writeLocalDemoStore } from "@/lib/local-demo-store";
import { sanitizePhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`create-order:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  if (!isSupabaseConfigured()) {
    try {
      const body = await req.json();
      const store = readLocalDemoStore();
      const items = Array.isArray(body.items) ? body.items : [];
      const orderCode = `VTX-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
      const orderId = `ord-${Date.now()}`;
      let subtotal = 0;
      const orderItems: import("@/lib/types").OrderItem[] = [];
      for (const it of items) {
        for (const p of store.products) {
          const v = p.variants?.find((vr) => vr.id === it.variantId);
          if (v) {
            const qty = Math.max(1, Number(it.quantity ?? 1));
            subtotal += p.discounted_price * qty;
            orderItems.push({
              id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              order_id: orderId,
              product_id: p.id,
              variant_id: v.id,
              product_name: p.name,
              product_sku: v.sku || p.sku,
              color_name: v.color_name,
              size: v.size,
              quantity: qty,
              unit_price: p.discounted_price,
              cancelled_quantity: 0,
            });
          }
        }
      }
      const deliveryCharge = body.deliveryMethod === "store_pickup" || subtotal >= 1999 ? 0 : 60;
      const totalAmount = subtotal + deliveryCharge;
      const newOrder = {
        id: orderId,
        order_code: orderCode,
        customer_name: String(body.customerName ?? ""),
        customer_mobile: sanitizePhone(String(body.customerMobile ?? "")),
        house_name: String(body.houseName ?? ""),
        street: String(body.street ?? ""),
        district: String(body.district ?? ""),
        state: String(body.state ?? "Kerala"),
        pin_code: String(body.pinCode ?? ""),
        delivery_method: (body.deliveryMethod === "store_pickup" ? "store_pickup" : "home_delivery") as "home_delivery" | "store_pickup",
        payment_method: "COD",
        subtotal,
        discount_amount: 0,
        delivery_charge: deliveryCharge,
        total_amount: totalAmount,
        stock_deducted: false,
        whatsapp_clicked: false,
        status: "PENDING WHATSAPP CONFIRMATION" as const,
        created_at: new Date().toISOString(),
        items: orderItems,
        history: [
          {
            id: `h-${Date.now()}`,
            new_status: "PENDING WHATSAPP CONFIRMATION",
            note: "Order created in local preview",
            created_at: new Date().toISOString(),
          },
        ],
      };
      store.orders.unshift(newOrder);
      writeLocalDemoStore(store);
      return NextResponse.json({ orderCode, orderId: newOrder.id, totalAmount });
    } catch {
      return NextResponse.json({ error: "Invalid local order" }, { status: 400 });
    }
  }

  try {
    const body = await req.json();
    const customerName = String(body.customerName ?? "").trim();
    const customerMobile = sanitizePhone(String(body.customerMobile ?? ""));
    const altMobile = body.altMobile ? sanitizePhone(String(body.altMobile)) : null;
    const houseName = String(body.houseName ?? "").trim();
    const street = String(body.street ?? "").trim();
    const district = String(body.district ?? "").trim();
    const state = String(body.state ?? "Kerala").trim();
    const pinCode = String(body.pinCode ?? "").trim();
    const deliveryInstructions = body.deliveryInstructions
      ? String(body.deliveryInstructions).trim()
      : null;
    const deliveryMethod =
      body.deliveryMethod === "store_pickup" ? "store_pickup" : "home_delivery";
    const couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : null;
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || customerMobile.length < 10) {
      return NextResponse.json(
        { error: "Full Name and valid 10-digit Mobile Number are required." },
        { status: 400 }
      );
    }

    if (deliveryMethod === "home_delivery" && (!houseName || !street || !district || !pinCode)) {
      return NextResponse.json(
        { error: "Complete delivery address (House, Street, District, PIN Code) is required." },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const sb = getSupabaseServer();
    const variantIds = items.map((i: { variantId: string }) => i.variantId).filter(Boolean);

    const { data: variants, error: varErr } = await sb
      .from("product_variants")
      .select("*, products(id, name, sku, discounted_price, price, is_available)")
      .in("id", variantIds);

    if (varErr || !variants || variants.length === 0) {
      return NextResponse.json(
        { error: "One or more selected products are no longer available." },
        { status: 400 }
      );
    }

    const variantMap = new Map<string, Record<string, unknown>>();
    variants.forEach((v) => variantMap.set(String(v.id), v));

    let subtotal = 0;
    const resolvedItems: {
      product_id: string;
      variant_id: string;
      product_name: string;
      product_sku: string;
      color_name: string;
      size: string;
      quantity: number;
      unit_price: number;
    }[] = [];

    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity ?? 1)));
      const v = variantMap.get(String(item.variantId));
      if (!v || !v.products) {
        return NextResponse.json({ error: "Selected variant does not exist." }, { status: 400 });
      }
      const p = v.products as Record<string, unknown>;
      if (!v.is_available || p.is_available === false) {
        return NextResponse.json(
          { error: `${String(p.name)} (${String(v.color_name)} / ${String(v.size)}) is currently unavailable.` },
          { status: 400 }
        );
      }
      if (Number(v.stock_quantity) < qty) {
        return NextResponse.json(
          { error: `Insufficient stock for ${String(p.name)} (${String(v.color_name)} / ${String(v.size)}). Available: ${String(v.stock_quantity)}` },
          { status: 400 }
        );
      }

      const unitPrice = Number(v.price_override ?? p.discounted_price ?? p.price ?? 0);
      subtotal += unitPrice * qty;
      resolvedItems.push({
        product_id: String(p.id),
        variant_id: String(v.id),
        product_name: String(p.name),
        product_sku: String(v.sku ?? p.sku ?? ""),
        color_name: String(v.color_name),
        size: String(v.size),
        quantity: qty,
        unit_price: unitPrice,
      });
    }

    // Server-side coupon validation
    let discountAmount = 0;
    let appliedCouponId: string | null = null;
    let appliedCouponCode: string | null = null;

    if (couponCode) {
      const { data: coupon } = await sb
        .from("coupons")
        .select("*")
        .ilike("code", couponCode)
        .maybeSingle();

      if (coupon && coupon.is_active) {
        const notExpired = !coupon.expires_at || new Date(coupon.expires_at).getTime() >= Date.now();
        const underLimit = coupon.max_uses === null || coupon.max_uses === undefined || coupon.used_count < coupon.max_uses;
        const meetsMin = subtotal >= Number(coupon.min_order_amount ?? 0);

        if (notExpired && underLimit && meetsMin) {
          const val = Number(coupon.discount_value ?? coupon.discount_percent ?? 0);
          discountAmount =
            coupon.discount_type === "flat"
              ? Math.min(subtotal, val)
              : Math.round((subtotal * val) / 100);
          appliedCouponId = coupon.id;
          appliedCouponCode = coupon.code;
        }
      }
    }

    // Server-side delivery charge calculation
    const settings = await getPublicSettings();
    let deliveryCharge = 0;
    if (deliveryMethod === "home_delivery") {
      const afterDiscount = Math.max(0, subtotal - discountAmount);
      if (settings.free_delivery_enabled && afterDiscount >= settings.free_delivery_threshold) {
        deliveryCharge = 0;
      } else {
        const distRate = settings.district_delivery_charges?.[district];
        deliveryCharge =
          distRate !== undefined && distRate !== null
            ? Number(distRate)
            : Number(settings.fixed_delivery_charge ?? 60);
      }
    }

    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryCharge);

    // Generate unique Order ID: VTX-2026-XXXXXX
    const year = new Date().getFullYear();
    const randomSeq = String(Math.floor(100000 + Math.random() * 900000));
    const orderCode = `VTX-${year}-${randomSeq}`;

    // IMPORTANT: Create order with status PENDING WHATSAPP CONFIRMATION and DO NOT deduct stock here!
    const { data: order, error: orderErr } = await sb
      .from("orders")
      .insert({
        order_code: orderCode,
        customer_name: customerName,
        customer_mobile: customerMobile,
        alt_mobile: altMobile,
        house_name: houseName || "Store Pickup",
        street: street || "Store Pickup",
        district: district || "Ernakulam",
        state: state || "Kerala",
        pin_code: pinCode || "000000",
        delivery_instructions: deliveryInstructions,
        delivery_method: deliveryMethod,
        payment_method: "COD",
        subtotal,
        discount_amount: discountAmount,
        delivery_charge: deliveryCharge,
        total_amount: totalAmount,
        coupon_code: appliedCouponCode,
        stock_deducted: false,
        whatsapp_clicked: false,
        status: "PENDING WHATSAPP CONFIRMATION",
      })
      .select("*")
      .single();

    if (orderErr || !order) {
      return NextResponse.json(
        { error: orderErr?.message || "Failed to create order." },
        { status: 500 }
      );
    }

    await sb.from("order_items").insert(
      resolvedItems.map((ri) => ({
        order_id: order.id,
        product_id: ri.product_id,
        variant_id: ri.variant_id,
        product_name: ri.product_name,
        product_sku: ri.product_sku,
        color_name: ri.color_name,
        size: ri.size,
        quantity: ri.quantity,
        unit_price: ri.unit_price,
        price: ri.unit_price,
        cancelled_quantity: 0,
      }))
    );

    await sb.from("order_status_history").insert({
      order_id: order.id,
      previous_status: null,
      new_status: "PENDING WHATSAPP CONFIRMATION",
      changed_by: "customer",
      note: "Order created via checkout (awaiting WhatsApp confirmation)",
    });

    if (appliedCouponId) {
      await sb.from("coupon_usage").insert({
        coupon_id: appliedCouponId,
        order_id: order.id,
        order_code: orderCode,
      });
      const { data: c } = await sb
        .from("coupons")
        .select("used_count")
        .eq("id", appliedCouponId)
        .single();
      await sb
        .from("coupons")
        .update({ used_count: Number(c?.used_count ?? 0) + 1 })
        .eq("id", appliedCouponId);
    }

    await sb.from("admin_notifications").insert({
      type: "new_order",
      title: `New Order ${orderCode}`,
      message: `${customerName} placed a COD order for ₹${totalAmount} (Pending WhatsApp Confirmation).`,
      reference_id: order.id,
    });

    return NextResponse.json({
      orderCode,
      orderId: order.id,
      totalAmount,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order placement failed" },
      { status: 500 }
    );
  }
}
