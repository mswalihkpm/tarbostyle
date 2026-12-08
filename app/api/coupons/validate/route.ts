import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore } from "@/lib/local-demo-store";

export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = await req.json();
    const cleanCode = String(code ?? "").trim().toUpperCase();
    const orderSubtotal = Number(subtotal ?? 0);

    if (!cleanCode) {
      return NextResponse.json({ error: "Please enter a coupon code." }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      const coupon = readLocalDemoStore().coupons.find(
        (c) => c.code.toUpperCase() === cleanCode && c.is_active
      );
      if (!coupon) {
        return NextResponse.json({ error: "Invalid coupon code. Try VOTEX10." }, { status: 404 });
      }
      if (orderSubtotal < coupon.min_order_amount) {
        return NextResponse.json(
          { error: `Minimum order of ₹${coupon.min_order_amount} required.` },
          { status: 400 }
        );
      }
      const discountAmount =
        coupon.discount_type === "flat"
          ? Math.min(orderSubtotal, coupon.discount_value)
          : Math.round((orderSubtotal * coupon.discount_value) / 100);
      return NextResponse.json({
        valid: true,
        couponId: coupon.id,
        code: coupon.code,
        discountType: coupon.discount_type,
        discountValue: coupon.discount_value,
        discountAmount,
      });
    }

    const sb = getSupabaseServer();
    const { data: coupon, error } = await sb
      .from("coupons")
      .select("*")
      .ilike("code", cleanCode)
      .maybeSingle();

    if (error || !coupon) {
      return NextResponse.json({ error: "Invalid coupon code." }, { status: 404 });
    }

    if (!coupon.is_active) {
      return NextResponse.json({ error: "This coupon is currently inactive." }, { status: 400 });
    }

    if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "This coupon has expired." }, { status: 400 });
    }

    if (coupon.max_uses !== null && coupon.max_uses !== undefined && coupon.used_count >= coupon.max_uses) {
      return NextResponse.json({ error: "This coupon has reached its usage limit." }, { status: 400 });
    }

    const minOrder = Number(coupon.min_order_amount ?? 0);
    if (orderSubtotal < minOrder) {
      return NextResponse.json(
        { error: `Minimum order of ₹${minOrder} required for this coupon.` },
        { status: 400 }
      );
    }

    const value = Number(coupon.discount_value ?? coupon.discount_percent ?? 0);
    let discountAmount = 0;
    if (coupon.discount_type === "flat") {
      discountAmount = Math.min(orderSubtotal, value);
    } else {
      discountAmount = Math.round((orderSubtotal * value) / 100);
    }

    return NextResponse.json({
      valid: true,
      couponId: coupon.id,
      code: coupon.code,
      discountType: coupon.discount_type,
      discountValue: value,
      discountAmount,
    });
  } catch {
    return NextResponse.json({ error: "Failed to validate coupon" }, { status: 500 });
  }
}
