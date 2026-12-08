import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore, writeLocalDemoStore } from "@/lib/local-demo-store";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

const TEMPLATE_HEADERS = [
  "product_name",
  "sku",
  "category",
  "original_price",
  "discounted_price",
  "description",
  "image_url",
  "back_image_url",
  "side_image_url",
  "color_name",
  "color_hex",
  "size",
  "variant_sku",
  "stock_quantity",
  "variant_price_override",
  "is_new_arrival",
  "is_best_seller",
  "is_featured",
];

const TEMPLATE_SAMPLE_ROWS = [
  {
    product_name: "Monochrome Heavyweight Oversized Tee",
    sku: "VTX101",
    category: "Oversized T-Shirts",
    original_price: 1299,
    discounted_price: 899,
    description: "280 GSM combed cotton oversized drop-shoulder t-shirt.",
    image_url: "https://example.com/vtx101-front.jpg",
    back_image_url: "https://example.com/vtx101-back.jpg",
    side_image_url: "",
    color_name: "Black",
    color_hex: "#141414",
    size: "M",
    variant_sku: "VTX101-BLK-M",
    stock_quantity: 10,
    variant_price_override: "",
    is_new_arrival: "true",
    is_best_seller: "true",
    is_featured: "true",
  },
  {
    product_name: "Monochrome Heavyweight Oversized Tee",
    sku: "VTX101",
    category: "Oversized T-Shirts",
    original_price: 1299,
    discounted_price: 899,
    description: "280 GSM combed cotton oversized drop-shoulder t-shirt.",
    image_url: "https://example.com/vtx101-front.jpg",
    back_image_url: "https://example.com/vtx101-back.jpg",
    side_image_url: "",
    color_name: "Black",
    color_hex: "#141414",
    size: "L",
    variant_sku: "VTX101-BLK-L",
    stock_quantity: 8,
    variant_price_override: "",
    is_new_arrival: "true",
    is_best_seller: "true",
    is_featured: "true",
  },
  {
    product_name: "Tactical Utility Cargo Pants",
    sku: "VTX102",
    category: "Cargo Pants",
    original_price: 2199,
    discounted_price: 1599,
    description: "Relaxed-tapered ripstop cotton cargo trousers.",
    image_url: "https://example.com/vtx102-front.jpg",
    back_image_url: "",
    side_image_url: "",
    color_name: "Charcoal",
    color_hex: "#262626",
    size: "32",
    variant_sku: "VTX102-CHR-32",
    stock_quantity: 12,
    variant_price_override: "",
    is_new_arrival: "true",
    is_best_seller: "false",
    is_featured: "false",
  },
];

function parseBool(val: unknown): boolean {
  const s = String(val ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes" || s === "y";
}

export async function GET() {
  try {
    await requireAdmin("products");

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(TEMPLATE_SAMPLE_ROWS, {
      header: TEMPLATE_HEADERS,
    });
    ws["!cols"] = TEMPLATE_HEADERS.map((h) => ({ wch: Math.max(16, h.length + 4) }));
    XLSX.utils.book_append_sheet(wb, ws, "Products");

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(buf, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="votex-bulk-products-template.xlsx"',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json(
      { error: msg },
      { status: msg === "FORBIDDEN" ? 403 : 401 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin("products");
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an Excel (.xlsx, .xls) or CSV (.csv) file." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size must be under 10 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const wb = XLSX.read(arrayBuffer, { type: "array" });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) {
      return NextResponse.json({ error: "Empty workbook." }, { status: 400 });
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[firstSheet],
      { defval: "" }
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No product rows found in the uploaded file." },
        { status: 400 }
      );
    }

    // Group rows by SKU so multiple variants belong to the same product
    const grouped = new Map<
      string,
      {
        product_name: string;
        sku: string;
        category: string;
        original_price: number;
        discounted_price: number;
        description: string;
        image_url: string;
        back_image_url: string;
        side_image_url: string;
        is_new_arrival: boolean;
        is_best_seller: boolean;
        is_featured: boolean;
        variants: {
          color_name: string;
          color_hex: string;
          size: string;
          variant_sku: string;
          stock_quantity: number;
          price_override: number | null;
        }[];
      }
    >();

    const rowErrors: string[] = [];

    rows.forEach((raw, idx) => {
      const rowNum = idx + 2;
      const productName = String(raw.product_name ?? "").trim();
      const sku = String(raw.sku ?? "").trim().toUpperCase();
      if (!productName || !sku) {
        rowErrors.push(`Row ${rowNum}: product_name and sku are required.`);
        return;
      }

      const originalPrice = Number(raw.original_price ?? 0);
      const discountedPrice = Number(raw.discounted_price || originalPrice);
      const colorName = String(raw.color_name ?? "Black").trim() || "Black";
      const colorHex = String(raw.color_hex ?? "#141414").trim() || "#141414";
      const size = String(raw.size ?? "M").trim().toUpperCase() || "M";
      const stockQty = Math.max(0, Math.floor(Number(raw.stock_quantity ?? 0)));
      const priceOverride =
        raw.variant_price_override !== "" && raw.variant_price_override !== undefined
          ? Number(raw.variant_price_override)
          : null;
      const variantSku =
        String(raw.variant_sku ?? "").trim().toUpperCase() ||
        `${sku}-${colorName.slice(0, 3).toUpperCase()}-${size}`;

      if (!grouped.has(sku)) {
        grouped.set(sku, {
          product_name: productName,
          sku,
          category: String(raw.category ?? "").trim(),
          original_price: originalPrice,
          discounted_price: discountedPrice,
          description: String(raw.description ?? "").trim(),
          image_url: String(raw.image_url ?? "").trim(),
          back_image_url: String(raw.back_image_url ?? "").trim(),
          side_image_url: String(raw.side_image_url ?? "").trim(),
          is_new_arrival: parseBool(raw.is_new_arrival),
          is_best_seller: parseBool(raw.is_best_seller),
          is_featured: parseBool(raw.is_featured),
          variants: [],
        });
      }

      grouped.get(sku)!.variants.push({
        color_name: colorName,
        color_hex: colorHex,
        size,
        variant_sku: variantSku,
        stock_quantity: stockQty,
        price_override: priceOverride,
      });
    });

    if (grouped.size === 0) {
      return NextResponse.json(
        { error: rowErrors[0] || "No valid product rows found.", rowErrors },
        { status: 400 }
      );
    }

    let productsCreated = 0;
    let variantsUpserted = 0;

    if (!isSupabaseConfigured()) {
      const store = readLocalDemoStore();
      for (const item of Array.from(grouped.values())) {
        const cat = store.categories.find(
          (c) =>
            c.name.toLowerCase() === item.category.toLowerCase() ||
            c.slug.toLowerCase() === item.category.toLowerCase()
        );
        const prodId = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        store.products.unshift({
          id: prodId,
          name: item.product_name,
          slug: `${slugify(item.product_name)}-${item.sku.toLowerCase()}`,
          sku: item.sku,
          description: item.description,
          category_id: cat?.id ?? null,
          category: cat ?? null,
          original_price: item.original_price,
          discounted_price: item.discounted_price,
          image_url: item.image_url || "/sequence/ezgif-frame-001.jpg",
          is_new_arrival: item.is_new_arrival,
          is_best_seller: item.is_best_seller,
          is_featured: item.is_featured,
          is_available: true,
          images: item.image_url
            ? [{ id: `img-${Date.now()}`, product_id: prodId, image_url: item.image_url, view_type: "front", sort_order: 0 }]
            : [],
          variants: item.variants.map((v, i) => ({
            id: `var-${Date.now()}-${i}`,
            product_id: prodId,
            color_name: v.color_name,
            color_hex: v.color_hex,
            size: v.size,
            sku: v.variant_sku,
            stock_quantity: v.stock_quantity,
            price_override: v.price_override,
            is_available: true,
          })),
        });
        productsCreated += 1;
        variantsUpserted += item.variants.length;
      }
      writeLocalDemoStore(store);
      return NextResponse.json({
        ok: true,
        productsCreated,
        variantsUpserted,
        rowErrors,
      });
    }

    const sb = getSupabaseServer();
    const { data: existingCategories } = await sb.from("categories").select("*");
    const catList = existingCategories ?? [];

    for (const item of Array.from(grouped.values())) {
      let categoryId: string | null = null;
      if (item.category) {
        const matched = catList.find(
          (c) =>
            String(c.name).toLowerCase() === item.category.toLowerCase() ||
            String(c.slug).toLowerCase() === item.category.toLowerCase()
        );
        if (matched) {
          categoryId = matched.id;
        } else {
          const { data: newCat } = await sb
            .from("categories")
            .insert({
              name: item.category,
              slug: slugify(item.category),
              is_visible: true,
            })
            .select("*")
            .single();
          if (newCat) {
            catList.push(newCat);
            categoryId = newCat.id;
          }
        }
      }

      const { data: existingProd } = await sb
        .from("products")
        .select("id")
        .eq("sku", item.sku)
        .maybeSingle();

      let productId = existingProd?.id;

      if (!productId) {
        const { data: inserted, error: insErr } = await sb
          .from("products")
          .insert({
            name: item.product_name,
            slug: `${slugify(item.product_name)}-${item.sku.toLowerCase()}`,
            sku: item.sku,
            description: item.description,
            category_id: categoryId,
            original_price: item.original_price,
            discounted_price: item.discounted_price,
            price: item.discounted_price,
            image_url: item.image_url || null,
            is_new_arrival: item.is_new_arrival,
            is_best_seller: item.is_best_seller,
            is_featured: item.is_featured,
            is_available: true,
          })
          .select("id")
          .single();

        if (insErr || !inserted) {
          rowErrors.push(`SKU ${item.sku}: ${insErr?.message || "insert failed"}`);
          continue;
        }
        productId = inserted.id;
        productsCreated += 1;

        const imgs: { product_id: string; image_url: string; view_type: string; sort_order: number }[] = [];
        if (item.image_url) imgs.push({ product_id: productId, image_url: item.image_url, view_type: "front", sort_order: 0 });
        if (item.back_image_url) imgs.push({ product_id: productId, image_url: item.back_image_url, view_type: "back", sort_order: 1 });
        if (item.side_image_url) imgs.push({ product_id: productId, image_url: item.side_image_url, view_type: "side", sort_order: 2 });
        if (imgs.length > 0) {
          await sb.from("product_images").insert(imgs);
        }
      } else {
        await sb
          .from("products")
          .update({
            name: item.product_name,
            description: item.description,
            category_id: categoryId,
            original_price: item.original_price,
            discounted_price: item.discounted_price,
            price: item.discounted_price,
            image_url: item.image_url || null,
            is_new_arrival: item.is_new_arrival,
            is_best_seller: item.is_best_seller,
            is_featured: item.is_featured,
            updated_at: new Date().toISOString(),
          })
          .eq("id", productId);
      }

      for (const v of item.variants) {
        await sb.from("product_variants").upsert(
          {
            product_id: productId,
            color_name: v.color_name,
            color_hex: v.color_hex,
            size: v.size,
            sku: v.variant_sku,
            stock_quantity: v.stock_quantity,
            price_override: v.price_override,
            is_available: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "product_id,color_name,size" }
        );
        variantsUpserted += 1;
      }
    }

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "BULK_UPLOAD_PRODUCTS",
      entity_type: "product",
      details: { productsCreated, variantsUpserted },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({
      ok: true,
      productsCreated,
      variantsUpserted,
      rowErrors,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Bulk upload failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "FORBIDDEN" ? 403 : 500 }
    );
  }
}
