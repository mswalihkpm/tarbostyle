import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore } from "@/lib/local-demo-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("reviews");
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ reviews: readLocalDemoStore().reviews });
    }
    const sb = getSupabaseServer();
    const { data } = await sb
      .from("reviews")
      .select("*, products(name, sku)")
      .order("created_at", { ascending: false });
    return NextResponse.json({ reviews: data ?? [] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin("reviews");
    const { id, is_approved } = await req.json();
    const sb = getSupabaseServer();
    await sb
      .from("reviews")
      .update({ is_approved: Boolean(is_approved) })
      .eq("id", id);

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: is_approved ? "APPROVE_REVIEW" : "HIDE_REVIEW",
      entity_type: "review",
      entity_id: id,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin("reviews");
    const { id } = await req.json();
    const sb = getSupabaseServer();
    await sb.from("reviews").delete().eq("id", id);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
