import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore, writeLocalDemoStore } from "@/lib/local-demo-store";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("products");
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ products: readLocalDemoStore().products });
    }
    const sb = getSupabaseServer();
    const [{ data: products }, { data: images }, { data: variants }] =
      await Promise.all([
        sb.from("products").select("*").order("created_at", { ascending: false }),
        sb.from("product_images").select("*").order("sort_order", { ascending: true }),
        sb.from("product_variants").select("*"),
      ]);

    return NextResponse.json({
      products: (products ?? []).map((p) => ({
        ...p,
        images: (images ?? []).filter((i) => i.product_id === p.id),
        variants: (variants ?? []).filter((v) => v.product_id === p.id),
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin("products");
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const sku = String(body.sku ?? "").trim().toUpperCase();

    if (!name || !sku) {
      return NextResponse.json(
        { error: "Product Name and SKU are required" },
        { status: 400 }
      );
    }

    const originalPrice = Number(body.original_price ?? 0);
    const discountedPrice = Number(body.discounted_price ?? originalPrice);

    const sb = getSupabaseServer();
    const { data: product, error } = await sb
      .from("products")
      .insert({
        name,
        slug: `${slugify(name)}-${sku.toLowerCase()}`,
        sku,
        description: body.description ?? "",
        category_id: body.category_id || null,
        original_price: originalPrice,
        discounted_price: discountedPrice,
        price: discountedPrice,
        image_url: body.image_url || body.images?.[0]?.image_url || null,
        video_url: body.video_url || null,
        is_new_arrival: Boolean(body.is_new_arrival),
        is_best_seller: Boolean(body.is_best_seller),
        is_featured: Boolean(body.is_featured),
        is_available: body.is_available !== false,
      })
      .select("*")
      .single();

    if (error || !product) {
      return NextResponse.json(
        { error: error?.message || "Failed to create product" },
        { status: 400 }
      );
    }

    if (Array.isArray(body.images) && body.images.length > 0) {
      await sb.from("product_images").insert(
        body.images.map(
          (img: { image_url: string; view_type?: string }, idx: number) => ({
            product_id: product.id,
            image_url: img.image_url,
            view_type: img.view_type || "additional",
            sort_order: idx,
          })
        )
      );
    }

    if (Array.isArray(body.variants) && body.variants.length > 0) {
      await sb.from("product_variants").insert(
        body.variants.map(
          (v: {
            color_name: string;
            color_hex?: string;
            size: string;
            sku?: string;
            stock_quantity: number;
            price_override?: number | null;
          }) => ({
            product_id: product.id,
            color_name: v.color_name,
            color_hex: v.color_hex || "#141414",
            size: v.size,
            sku: v.sku || `${sku}-${v.color_name.slice(0, 3).toUpperCase()}-${v.size}`,
            stock_quantity: Math.max(0, Number(v.stock_quantity ?? 0)),
            price_override: v.price_override ? Number(v.price_override) : null,
            is_available: true,
          })
        )
      );
    }

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "CREATE_PRODUCT",
      entity_type: "product",
      entity_id: product.id,
      details: { name, sku },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ product });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin("products");
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: "Product id required" }, { status: 400 });
    }
    const sb = getSupabaseServer();

    const updateFields: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.name !== undefined) updateFields.name = body.name;
    if (body.description !== undefined) updateFields.description = body.description;
    if (body.category_id !== undefined) updateFields.category_id = body.category_id || null;
    if (body.image_url !== undefined) updateFields.image_url = body.image_url || null;
    if (body.original_price !== undefined) updateFields.original_price = Number(body.original_price);
    if (body.discounted_price !== undefined) {
      updateFields.discounted_price = Number(body.discounted_price);
      updateFields.price = Number(body.discounted_price);
    }
    if (body.is_new_arrival !== undefined) updateFields.is_new_arrival = Boolean(body.is_new_arrival);
    if (body.is_best_seller !== undefined) updateFields.is_best_seller = Boolean(body.is_best_seller);
    if (body.is_featured !== undefined) updateFields.is_featured = Boolean(body.is_featured);
    if (body.is_available !== undefined) updateFields.is_available = Boolean(body.is_available);

    await sb.from("products").update(updateFields).eq("id", body.id);

    if (Array.isArray(body.variants)) {
      for (const v of body.variants) {
        if (v.id) {
          await sb
            .from("product_variants")
            .update({
              stock_quantity: Math.max(0, Number(v.stock_quantity ?? 0)),
              price_override: v.price_override ? Number(v.price_override) : null,
              is_available: v.is_available !== false,
              updated_at: new Date().toISOString(),
            })
            .eq("id", v.id);
        } else {
          await sb.from("product_variants").insert({
            product_id: body.id,
            color_name: v.color_name,
            color_hex: v.color_hex || "#141414",
            size: v.size,
            sku: v.sku || null,
            stock_quantity: Math.max(0, Number(v.stock_quantity ?? 0)),
            price_override: v.price_override ? Number(v.price_override) : null,
            is_available: true,
          });
        }
      }
    }

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin("products");
    const { id } = await req.json();
    if (!id) return NextResponse.json({ error: "Product id required" }, { status: 400 });
    const sb = getSupabaseServer();
    await sb.from("products").delete().eq("id", id);
    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "DELETE_PRODUCT",
      entity_type: "product",
      entity_id: id,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
