import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin("backups");
    const type = req.nextUrl.searchParams.get("type") || "full";
    const sb = getSupabaseServer();

    const [
      { data: categories },
      { data: products },
      { data: variants },
      { data: orders },
      { data: orderItems },
      { data: coupons },
      { data: reviews },
      { data: auditLogs },
    ] = await Promise.all([
      sb.from("categories").select("*"),
      sb.from("products").select("*"),
      sb.from("product_variants").select("*"),
      sb.from("orders").select("*").order("created_at", { ascending: false }),
      sb.from("order_items").select("*"),
      sb.from("coupons").select("*"),
      sb.from("reviews").select("*"),
      sb.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200),
    ]);

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "EXPORT_BACKUP",
      entity_type: "backup",
      details: { type },
    });

    if (type === "orders_csv") {
      const headers = [
        "Order ID",
        "Customer Name",
        "Mobile",
        "Delivery Method",
        "District",
        "Status",
        "Subtotal",
        "Discount",
        "Delivery",
        "Total",
        "Created At",
      ];
      const rows = (orders ?? []).map((o) => [
        o.order_code,
        `"${String(o.customer_name ?? "").replace(/"/g, '""')}"`,
        o.customer_mobile,
        o.delivery_method,
        o.district,
        o.status,
        o.subtotal,
        o.discount_amount,
        o.delivery_charge,
        o.total_amount,
        o.created_at,
      ]);
      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="votex-orders-${Date.now()}.csv"`,
        },
      });
    }

    if (type === "stock_csv") {
      const pMap = new Map<string, Record<string, unknown>>();
      (products ?? []).forEach((p) => pMap.set(String(p.id), p));
      const headers = ["Product", "SKU", "Colour", "Size", "Stock Quantity", "Available"];
      const rows = (variants ?? []).map((v) => {
        const p = pMap.get(String(v.product_id));
        return [
          `"${String(p?.name ?? "").replace(/"/g, '""')}"`,
          v.sku || p?.sku || "",
          v.color_name,
          v.size,
          v.stock_quantity,
          v.is_available,
        ];
      });
      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="votex-stock-${Date.now()}.csv"`,
        },
      });
    }

    return new NextResponse(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          categories,
          products,
          variants,
          orders,
          orderItems,
          coupons,
          reviews,
          auditLogs,
        },
        null,
        2
      ),
      {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="votex-backup-${Date.now()}.json"`,
        },
      }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
