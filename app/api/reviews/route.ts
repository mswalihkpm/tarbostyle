import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { sanitizePhone } from "@/lib/format";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const { productId, orderCode, mobile, rating, comment, imageUrls } = await req.json();
    const cleanCode = String(orderCode ?? "").trim().toUpperCase();
    const cleanMobile = sanitizePhone(String(mobile ?? ""));
    const cleanComment = String(comment ?? "").trim();
    const numRating = Math.min(5, Math.max(1, Math.round(Number(rating ?? 5))));

    if (!productId || !cleanCode || cleanMobile.length < 10 || !cleanComment) {
      return NextResponse.json(
        { error: "Order ID, Mobile Number, Rating, and Review Comment are required." },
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
      return NextResponse.json(
        { error: "Order verification failed. Check your Order ID and Mobile Number." },
        { status: 403 }
      );
    }

    if (!["DELIVERED", "ORDER CONFIRMED", "SHIPPED", "OUT FOR DELIVERY"].includes(order.status)) {
      return NextResponse.json(
        { error: "Only confirmed or delivered orders are eligible to submit reviews." },
        { status: 403 }
      );
    }

    const { data: orderItem } = await sb
      .from("order_items")
      .select("id")
      .eq("order_id", order.id)
      .eq("product_id", productId)
      .maybeSingle();

    if (!orderItem) {
      return NextResponse.json(
        { error: "This product was not found in the specified order." },
        { status: 403 }
      );
    }

    const { data: existing } = await sb
      .from("reviews")
      .select("id")
      .eq("order_id", order.id)
      .eq("product_id", productId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "You have already submitted a review for this purchase." },
        { status: 409 }
      );
    }

    const { data: review, error: revErr } = await sb
      .from("reviews")
      .insert({
        product_id: productId,
        order_id: order.id,
        order_code: order.order_code,
        customer_name: order.customer_name,
        rating: numRating,
        comment: cleanComment,
        is_approved: false,
      })
      .select("*")
      .single();

    if (revErr || !review) {
      return NextResponse.json(
        { error: revErr?.message || "Failed to submit review" },
        { status: 500 }
      );
    }

    if (Array.isArray(imageUrls) && imageUrls.length > 0) {
      await sb.from("review_images").insert(
        imageUrls.slice(0, 4).map((url: string) => ({
          review_id: review.id,
          image_url: String(url),
        }))
      );
    }

    await sb.from("admin_notifications").insert({
      type: "new_review",
      title: `New Review Pending Approval`,
      message: `${order.customer_name} left a ${numRating}★ review on order ${order.order_code}.`,
      reference_id: review.id,
    });

    return NextResponse.json({
      ok: true,
      message: "Thank you! Your review has been submitted and is awaiting admin approval.",
    });
  } catch {
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
