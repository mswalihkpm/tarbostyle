import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";
import { readLocalDemoStore } from "@/lib/local-demo-store";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("categories");
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ categories: readLocalDemoStore().categories });
    }
    const sb = getSupabaseServer();
    const { data } = await sb
      .from("categories")
      .select("*")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });
    return NextResponse.json({ categories: data ?? [] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin("categories");
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    if (!name) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }
    const sb = getSupabaseServer();
    const { data, error } = await sb
      .from("categories")
      .insert({
        name,
        slug: slugify(body.slug || name),
        description: body.description ?? null,
        image_url: body.image_url ?? null,
        display_order: Number(body.display_order ?? 0),
        is_visible: body.is_visible !== false,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "CREATE_CATEGORY",
      entity_type: "category",
      entity_id: data.id,
      details: { name },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ category: data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin("categories");
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: "Category id required" }, { status: 400 });
    }
    const sb = getSupabaseServer();
    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) {
      updateData.name = String(body.name).trim();
      updateData.slug = slugify(body.slug || body.name);
    }
    if (body.image_url !== undefined) updateData.image_url = body.image_url;
    if (body.is_visible !== undefined) updateData.is_visible = Boolean(body.is_visible);
    if (body.display_order !== undefined) updateData.display_order = Number(body.display_order);

    const { data, error } = await sb
      .from("categories")
      .update(updateData)
      .eq("id", body.id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    revalidatePath("/", "layout");
    return NextResponse.json({ category: data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin("categories");
    const { id, reassignCategoryId, forceDelete } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Category id required" }, { status: 400 });
    }
    const sb = getSupabaseServer();

    const { count } = await sb
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    if ((count ?? 0) > 0) {
      if (reassignCategoryId) {
        await sb
          .from("products")
          .update({ category_id: reassignCategoryId })
          .eq("category_id", id);
      } else if (!forceDelete) {
        return NextResponse.json(
          {
            error: `This category has ${count} product(s). Please reassign them to another category or confirm safe deletion.`,
            requiresReassignment: true,
            productCount: count,
          },
          { status: 409 }
        );
      } else {
        await sb
          .from("products")
          .update({ category_id: null })
          .eq("category_id", id);
      }
    }

    await sb.from("categories").delete().eq("id", id);
    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "DELETE_CATEGORY",
      entity_type: "category",
      entity_id: id,
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
