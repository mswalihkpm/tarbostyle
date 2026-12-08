import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore } from "@/lib/local-demo-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!isSupabaseConfigured()) {
      const store = readLocalDemoStore();
      const confirmedStatuses = new Set(["ORDER CONFIRMED", "PROCESSING", "SHIPPED", "OUT FOR DELIVERY", "DELIVERED"]);
      const confirmedOrders = store.orders.filter((o) => confirmedStatuses.has(o.status));
      const confirmedSales = confirmedOrders.reduce((s, o) => s + Number(o.total_amount ?? 0), 0);
      return NextResponse.json({
        admin,
        metrics: {
          totalOrders: store.orders.length,
          pendingOrders: store.orders.filter((o) => o.status === "PENDING WHATSAPP CONFIRMATION").length,
          confirmedOrders: confirmedOrders.length,
          deliveredOrders: store.orders.filter((o) => o.status === "DELIVERED").length,
          cancelledOrders: store.orders.filter((o) => o.status === "CANCELLED").length,
          confirmedSales,
          dailySales: confirmedSales,
          monthlySales: confirmedSales,
          lowStockCount: 2,
          outOfStockCount: 1,
        },
        lowStock: [],
        outOfStock: [],
        notifications: [
          {
            id: "local-1",
            title: "Local Preview Mode Active",
            message: "Showing example products & orders. Add SUPABASE_SERVICE_ROLE_KEY in .env.local when ready.",
            created_at: new Date().toISOString(),
          },
        ],
        unreadNotifications: 1,
      });
    }
    const sb = getSupabaseServer();

    const [{ data: orders }, { data: variants }, { data: notifications }] =
      await Promise.all([
        sb
          .from("orders")
          .select("id, status, total_amount, created_at, stock_deducted")
          .order("created_at", { ascending: false }),
        sb
          .from("product_variants")
          .select("id, color_name, size, stock_quantity, products(name, sku)")
          .lte("stock_quantity", 5),
        sb
          .from("admin_notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    const allOrders = orders ?? [];
    const confirmedStatuses = new Set([
      "ORDER CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "OUT FOR DELIVERY",
      "DELIVERED",
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);

    let confirmedSales = 0;
    let dailySales = 0;
    let monthlySales = 0;
    let pendingCount = 0;
    let confirmedCount = 0;
    let deliveredCount = 0;
    let cancelledCount = 0;

    for (const o of allOrders) {
      const amt = Number(o.total_amount ?? 0);
      if (o.status === "PENDING WHATSAPP CONFIRMATION") pendingCount += 1;
      if (o.status === "DELIVERED") deliveredCount += 1;
      if (o.status === "CANCELLED") cancelledCount += 1;
      if (confirmedStatuses.has(o.status)) {
        confirmedCount += 1;
        confirmedSales += amt;
        if (String(o.created_at).startsWith(todayStr)) dailySales += amt;
        if (String(o.created_at).startsWith(monthStr)) monthlySales += amt;
      }
    }

    const lowStock = (variants ?? []).filter((v) => v.stock_quantity > 0);
    const outOfStock = (variants ?? []).filter((v) => v.stock_quantity === 0);
    const unreadNotifications = (notifications ?? []).filter((n) => !n.is_read).length;

    return NextResponse.json({
      admin,
      metrics: {
        totalOrders: allOrders.length,
        pendingOrders: pendingCount,
        confirmedOrders: confirmedCount,
        deliveredOrders: deliveredCount,
        cancelledOrders: cancelledCount,
        confirmedSales,
        dailySales,
        monthlySales,
        lowStockCount: lowStock.length,
        outOfStockCount: outOfStock.length,
      },
      lowStock,
      outOfStock,
      notifications: notifications ?? [],
      unreadNotifications,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json(
      { error: msg },
      { status: msg === "FORBIDDEN" ? 403 : 401 }
    );
  }
}
