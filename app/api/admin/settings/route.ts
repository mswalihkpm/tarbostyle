import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { DEFAULT_PUBLIC_SETTINGS, getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("content");
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ settings: DEFAULT_PUBLIC_SETTINGS });
    }
    const sb = getSupabaseServer();
    const { data } = await sb
      .from("website_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    return NextResponse.json({ settings: data ?? {} });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin("content");
    const body = await req.json();
    const sb = getSupabaseServer();

    const payload: Record<string, unknown> = {
      id: 1,
      updated_at: new Date().toISOString(),
    };

    const allowedFields = [
      "store_name",
      "brand_description",
      "whatsapp_number",
      "instagram_url",
      "store_address",
      "google_maps_url",
      "opening_hours",
      "fixed_delivery_charge",
      "district_delivery_charges",
      "free_delivery_enabled",
      "free_delivery_threshold",
      "store_pickup_info",
      "promo_banners",
    ];

    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        payload[key] = body[key];
      }
    }

    const { error } = await sb
      .from("website_settings")
      .upsert(payload, { onConflict: "id" });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await sb.from("audit_logs").insert({
      admin_id: admin.id,
      admin_username: admin.username,
      action: "UPDATE_WEBSITE_SETTINGS",
      entity_type: "website_settings",
      entity_id: "1",
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }
}
