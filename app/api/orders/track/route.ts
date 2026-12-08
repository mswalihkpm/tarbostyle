import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { sanitizePhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`track:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many tracking attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const { orderCode, mobile } = await req.json();
    const cleanCode = String(orderCode ?? "").trim().toUpperCase();
    const cleanMobile = sanitizePhone(String(mobile ?? ""));

    if (!cleanCode || cleanMobile.length < 10) {
      return NextResponse.json(
        { error: "Please enter both your Order ID and 10-digit Mobile Number." },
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
        { error: "No matching order found for this Order ID and Mobile Number." },
        { status: 404 }
      );
    }

    const [{ data: items }, { data: history }, { data: cancellations }] =
      await Promise.all([
        sb.from("order_items").select("*").eq("order_id", order.id),
        sb
          .from("order_status_history")
          .select("*")
          .eq("order_id", order.id)
          .order("created_at", { ascending: true }),
        sb
          .from("cancellation_requests")
          .select("*")
          .eq("order_id", order.id)
          .order("created_at", { ascending: false }),
      ]);

    return NextResponse.json({
      order,
      items: items ?? [],
      history: history ?? [],
      cancellations: cancellations ?? [],
    });
  } catch {
    return NextResponse.json({ error: "Failed to track order" }, { status: 500 });
  }
}
