import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("orders");
    if (!isSupabaseConfigured()) return NextResponse.json({ requests: [] });
    const sb = getSupabaseServer();
    const { data } = await sb
      .from("cancellation_requests")
      .select("*")
      .order("created_at", { ascending: false });

    return NextResponse.json({ requests: data ?? [] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin("orders");
    const { requestId, action, note } = await req.json();
    const sb = getSupabaseServer();

    if (!requestId || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    if (action === "approve") {
      const { data, error } = await sb.rpc(
        "approve_cancellation_and_restore_stock",
        {
          p_request_id: requestId,
          p_admin_username: admin.username,
          p_note: note ?? "",
        }
      );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      if (!data?.ok) {
        return NextResponse.json(
          { error: data?.error || "Failed to approve cancellation" },
          { status: 400 }
        );
      }
      return NextResponse.json(data);
    }

    // Reject cancellation request
    await sb
      .from("cancellation_requests")
      .update({
        status: "rejected",
        reviewed_by: admin.username,
        review_note: note ?? "",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", requestId);

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "REJECT_CANCELLATION",
      entity_type: "cancellation_request",
      entity_id: requestId,
      details: { note },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
