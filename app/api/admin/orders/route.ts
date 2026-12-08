import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore, writeLocalDemoStore } from "@/lib/local-demo-store";
import { buildWhatsAppUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("orders");
    const statusFilter = req.nextUrl.searchParams.get("status");
    const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase();

    if (!isSupabaseConfigured()) {
      let result = [...readLocalDemoStore().orders];
      if (statusFilter && statusFilter !== "ALL") {
        result = result.filter((o) => o.status === statusFilter);
      }
      if (q) {
        result = result.filter(
          (o) =>
            o.order_code.toLowerCase().includes(q) ||
            o.customer_name.toLowerCase().includes(q) ||
            o.customer_mobile.toLowerCase().includes(q)
        );
      }
      return NextResponse.json({ orders: result });
    }

    const sb = getSupabaseServer();

    const [{ data: orders }, { data: items }, { data: history }] = await Promise.all([
      sb.from("orders").select("*").order("created_at", { ascending: false }),
      sb.from("order_items").select("*"),
      sb
        .from("order_status_history")
        .select("*")
        .order("created_at", { ascending: true }),
    ]);

    const itemsMap = new Map<string, Record<string, unknown>[]>();
    (items ?? []).forEach((it) => {
      const list = itemsMap.get(String(it.order_id)) ?? [];
      list.push(it);
      itemsMap.set(String(it.order_id), list);
    });

    const historyMap = new Map<string, Record<string, unknown>[]>();
    (history ?? []).forEach((h) => {
      const list = historyMap.get(String(h.order_id)) ?? [];
      list.push(h);
      historyMap.set(String(h.order_id), list);
    });

    let result = (orders ?? []).map((o) => ({
      ...o,
      items: itemsMap.get(String(o.id)) ?? [],
      history: historyMap.get(String(o.id)) ?? [],
    }));

    if (statusFilter && statusFilter !== "ALL") {
      result = result.filter((o) => o.status === statusFilter);
    }

    if (q) {
      result = result.filter(
        (o) =>
          String(o.order_code ?? "").toLowerCase().includes(q) ||
          String(o.customer_name ?? "").toLowerCase().includes(q) ||
          String(o.customer_mobile ?? "").toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ orders: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin("orders");
    const { orderId, action, newStatus, note } = await req.json();
    const sb = getSupabaseServer();

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    if (action === "confirm") {
      // Atomic RPC: validates stock, deducts stock once, prevents negative stock & double deduction
      const { data, error } = await sb.rpc("confirm_order_and_deduct_stock", {
        p_order_id: orderId,
        p_admin_username: admin.username,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      if (!data?.ok) {
        return NextResponse.json(
          { error: data?.error || "Could not confirm order" },
          { status: 400 }
        );
      }
      return NextResponse.json(data);
    }

    if (action === "contact_whatsapp") {
      const { data: order } = await sb
        .from("orders")
        .select("customer_mobile, customer_name, order_code")
        .eq("id", orderId)
        .single();
      if (!order) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }
      const msg = `Hello ${order.customer_name}, regarding your THE VOTEX MEN order ${order.order_code}:`;
      const url = buildWhatsAppUrl(order.customer_mobile, msg);
      return NextResponse.json({ url });
    }

    if (action === "update_status" && newStatus) {
      const { data: current } = await sb
        .from("orders")
        .select("status, order_code")
        .eq("id", orderId)
        .single();

      if (!current) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }

      if (newStatus === "ORDER CONFIRMED") {
        return NextResponse.json(
          { error: "Use the Confirm Order action to atomically deduct stock." },
          { status: 400 }
        );
      }

      await sb.from("orders").update({ status: newStatus }).eq("id", orderId);

      await sb.from("order_status_history").insert({
        order_id: orderId,
        previous_status: current.status,
        new_status: newStatus,
        changed_by: admin.username,
        note: note || `Status updated to ${newStatus}`,
      });

      await sb.from("audit_logs").insert({
        admin_id: admin.id,
        admin_username: admin.username,
        action: "UPDATE_ORDER_STATUS",
        entity_type: "order",
        entity_id: orderId,
        details: { order_code: current.order_code, from: current.status, to: newStatus },
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
