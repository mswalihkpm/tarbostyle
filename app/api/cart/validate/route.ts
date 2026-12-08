import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ items: [] });
  }

  try {
    const { items } = await req.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const variantIds = items.map((i) => i.variantId).filter(Boolean);
    const sb = getSupabaseServer();

    const { data: variants } = await sb
      .from("product_variants")
      .select("*, products(id, name, slug, sku, original_price, discounted_price, price, image_url, is_available)")
      .in("id", variantIds);

    const variantMap = new Map<string, Record<string, unknown>>();
    (variants ?? []).forEach((v) => variantMap.set(String(v.id), v));

    const validated = items.map((item) => {
      const v = variantMap.get(String(item.variantId));
      if (!v || !v.products) {
        return { ...item, available: false, maxStock: 0 };
      }
      const p = v.products as Record<string, unknown>;
      const unitPrice = Number(
        v.price_override ?? p.discounted_price ?? p.price ?? 0
      );
      const originalPrice = Number(p.original_price ?? unitPrice);
      const stock = Number(v.stock_quantity ?? 0);
      const isAvail = Boolean(v.is_available && p.is_available !== false && stock > 0);

      return {
        ...item,
        name: String(p.name ?? item.name),
        sku: String(v.sku ?? p.sku ?? item.sku),
        price: unitPrice,
        originalPrice,
        maxStock: stock,
        available: isAvail,
        quantity: Math.min(Math.max(1, Number(item.quantity ?? 1)), Math.max(1, stock)),
      };
    });

    return NextResponse.json({ items: validated });
  } catch {
    return NextResponse.json({ error: "Validation failed" }, { status: 500 });
  }
}
