import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore } from "@/lib/local-demo-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("coupons");
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ coupons: readLocalDemoStore().coupons });
    }
    const sb = getSupabaseServer();
    const { data } = await sb
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });
    return NextResponse.json({ coupons: data ?? [] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("coupons");
    const body = await req.json();
    const code = String(body.code ?? "").trim().toUpperCase();
    if (!code) return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });

    const sb = getSupabaseServer();
    const { data, error } = await sb
      .from("coupons")
      .insert({
        code,
        offer_title: body.offer_title || null,
        discount_type: body.discount_type === "flat" ? "flat" : "percentage",
        discount_value: Number(body.discount_value ?? 0),
        discount_percent:
          body.discount_type === "flat" ? 0 : Number(body.discount_value ?? 0),
        min_order_amount: Number(body.min_order_amount ?? 0),
        max_uses: body.max_uses ? Number(body.max_uses) : null,
        expires_at: body.expires_at || null,
        is_active: body.is_active !== false,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ coupon: data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin("coupons");
    const body = await req.json();
    if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
    const sb = getSupabaseServer();
    await sb
      .from("coupons")
      .update({ is_active: Boolean(body.is_active) })
      .eq("id", body.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin("coupons");
    const { id } = await req.json();
    const sb = getSupabaseServer();
    await sb.from("coupons").delete().eq("id", id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
