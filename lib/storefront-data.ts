import { getSupabaseServer, isSupabaseConfigured } from "./supabase-server";
import { readLocalDemoStore } from "./local-demo-store";
import { Category, Product, ProductImage, ProductVariant, ReviewRecord } from "./types";

function mapProductRow(
  row: Record<string, unknown>,
  imagesMap: Map<string, ProductImage[]>,
  variantsMap: Map<string, ProductVariant[]>,
  categoriesMap: Map<string, Category>
): Product {
  const id = String(row.id);
  const original = Number(row.original_price ?? row.price ?? 0);
  const discounted = Number(row.discounted_price ?? row.price ?? original);
  const catId = row.category_id ? String(row.category_id) : null;

  return {
    id,
    name: String(row.name ?? ""),
    slug: String(row.slug ?? id),
    sku: String(row.sku ?? `VTX-${id.slice(0, 6).toUpperCase()}`),
    description: row.description ? String(row.description) : "",
    category_id: catId,
    category: catId ? categoriesMap.get(catId) ?? null : null,
    original_price: original,
    discounted_price: discounted,
    image_url: row.image_url ? String(row.image_url) : null,
    video_url: row.video_url ? String(row.video_url) : null,
    is_new_arrival: Boolean(row.is_new_arrival),
    is_best_seller: Boolean(row.is_best_seller),
    is_featured: Boolean(row.is_featured),
    is_available: row.is_available !== false,
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
    images: imagesMap.get(id) ?? [],
    variants: variantsMap.get(id) ?? [],
  };
}

export async function getVisibleCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    return readLocalDemoStore().categories.filter((c) => c.is_visible);
  }
  try {
    const sb = getSupabaseServer();
    const { data, error } = await sb
      .from("categories")
      .select("*")
      .eq("is_visible", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });
    if (error || !data) return [];
    return data as Category[];
  } catch {
    return [];
  }
}

export async function getProductsCatalog(options?: {
  categorySlug?: string;
  search?: string;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  newArrival?: boolean;
  bestSeller?: boolean;
  featured?: boolean;
  discountedOnly?: boolean;
  sort?: "latest" | "price_asc" | "price_desc" | "popular";
  limit?: number;
}): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    let list = [...readLocalDemoStore().products];
    if (options?.categorySlug) {
      const t = options.categorySlug.toLowerCase();
      list = list.filter((p) => p.category?.slug?.toLowerCase() === t || p.category_id === options.categorySlug);
    }
    if (options?.newArrival) list = list.filter((p) => p.is_new_arrival);
    if (options?.bestSeller) list = list.filter((p) => p.is_best_seller);
    if (options?.featured) list = list.filter((p) => p.is_featured);
    if (options?.limit) list = list.slice(0, options.limit);
    return list;
  }
  try {
    const sb = getSupabaseServer();

    const [{ data: categoriesData }, { data: productsData }, { data: imagesData }, { data: variantsData }] =
      await Promise.all([
        sb.from("categories").select("*"),
        sb
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),
        sb
          .from("product_images")
          .select("*")
          .order("sort_order", { ascending: true }),
        sb.from("product_variants").select("*"),
      ]);

    const categoriesMap = new Map<string, Category>();
    (categoriesData ?? []).forEach((c) =>
      categoriesMap.set(String(c.id), c as Category)
    );

    const imagesMap = new Map<string, ProductImage[]>();
    (imagesData ?? []).forEach((img) => {
      const pid = String(img.product_id);
      const list = imagesMap.get(pid) ?? [];
      list.push(img as ProductImage);
      imagesMap.set(pid, list);
    });

    const variantsMap = new Map<string, ProductVariant[]>();
    (variantsData ?? []).forEach((v) => {
      const pid = String(v.product_id);
      const list = variantsMap.get(pid) ?? [];
      list.push(v as ProductVariant);
      variantsMap.set(pid, list);
    });

    let products = (productsData ?? []).map((row) =>
      mapProductRow(row, imagesMap, variantsMap, categoriesMap)
    );

    if (options?.categorySlug) {
      const target = options.categorySlug.toLowerCase();
      products = products.filter(
        (p) =>
          p.category?.slug?.toLowerCase() === target ||
          p.category?.id === options.categorySlug
      );
    }

    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.description ?? "").toLowerCase().includes(q)
      );
    }

    if (options?.newArrival) {
      products = products.filter((p) => p.is_new_arrival);
    }
    if (options?.bestSeller) {
      products = products.filter((p) => p.is_best_seller);
    }
    if (options?.featured) {
      products = products.filter((p) => p.is_featured);
    }
    if (options?.discountedOnly) {
      products = products.filter((p) => p.original_price > p.discounted_price);
    }
    if (options?.minPrice !== undefined) {
      products = products.filter((p) => p.discounted_price >= options.minPrice!);
    }
    if (options?.maxPrice !== undefined) {
      products = products.filter((p) => p.discounted_price <= options.maxPrice!);
    }
    if (options?.size) {
      const s = options.size.toLowerCase();
      products = products.filter((p) =>
        p.variants?.some(
          (v) => v.size.toLowerCase() === s && v.stock_quantity > 0 && v.is_available
        )
      );
    }
    if (options?.color) {
      const c = options.color.toLowerCase();
      products = products.filter((p) =>
        p.variants?.some(
          (v) =>
            v.color_name.toLowerCase() === c && v.stock_quantity > 0 && v.is_available
        )
      );
    }

    if (options?.sort === "price_asc") {
      products.sort((a, b) => a.discounted_price - b.discounted_price);
    } else if (options?.sort === "price_desc") {
      products.sort((a, b) => b.discounted_price - a.discounted_price);
    } else if (options?.sort === "popular") {
      products.sort(
        (a, b) => Number(b.is_best_seller) - Number(a.is_best_seller)
      );
    }

    if (options?.limit && options.limit > 0) {
      products = products.slice(0, options.limit);
    }

    return products;
  } catch {
    return [];
  }
}

export async function getProductBySlug(slugOrId: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    return (
      readLocalDemoStore().products.find(
        (p) => p.slug === slugOrId || p.id === slugOrId
      ) ?? null
    );
  }
  try {
    const all = await getProductsCatalog();
    return (
      all.find(
        (p) => p.slug === slugOrId || p.id === slugOrId
      ) ?? null
    );
  } catch {
    return null;
  }
}

export async function getApprovedReviews(productId?: string): Promise<ReviewRecord[]> {
  if (!isSupabaseConfigured()) {
    const all = readLocalDemoStore().reviews.filter((r) => r.is_approved);
    return productId ? all.filter((r) => r.product_id === productId) : all;
  }
  try {
    const sb = getSupabaseServer();
    let query = sb
      .from("reviews")
      .select("*, review_images(id, image_url)")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(20);

    if (productId) {
      query = query.eq("product_id", productId);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return data.map((r) => ({
      id: r.id,
      product_id: r.product_id,
      order_id: r.order_id,
      order_code: r.order_code,
      customer_name: r.customer_name || "Verified Customer",
      rating: Number(r.rating ?? 5),
      comment: String(r.comment ?? ""),
      is_approved: Boolean(r.is_approved),
      created_at: String(r.created_at),
      images: Array.isArray(r.review_images) ? r.review_images : [],
    }));
  } catch {
    return [];
  }
}
