import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer } from "@/lib/supabase-server";

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    const { id, markAll } = await req.json();
    const sb = getSupabaseServer();

    if (markAll) {
      await sb
        .from("admin_notifications")
        .update({ is_read: true })
        .eq("is_read", false);
    } else if (id) {
      await sb
        .from("admin_notifications")
        .update({ is_read: true })
        .eq("id", id);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
