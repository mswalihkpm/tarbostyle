import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { PublicSettings } from "./types";

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "";

const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);
}

export function getSupabaseServer(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    throw new Error(
      "Supabase environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
        }),
    },
  });
}

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  store_name: "THE VOTEX MEN",
  brand_description:
    "Architectural menswear crafted in monochrome. Engineered for the modern man across Kerala and beyond.",
  instagram_url: "https://instagram.com",
  store_address: "THE VOTEX MEN Flagship Studio, MG Road, Kochi, Kerala 682016",
  google_maps_url: "https://maps.google.com",
  opening_hours: "Mon – Sun: 10:00 AM – 9:00 PM",
  fixed_delivery_charge: 60,
  district_delivery_charges: {},
  free_delivery_enabled: true,
  free_delivery_threshold: 1999,
  store_pickup_info:
    "Ready within 4 hours after WhatsApp order confirmation. Bring your Order ID at pickup.",
  promo_banners: [],
  has_whatsapp: false,
};

export async function getPublicSettings(): Promise<PublicSettings> {
  if (!isSupabaseConfigured()) return DEFAULT_PUBLIC_SETTINGS;
  try {
    const sb = getSupabaseServer();
    const { data, error } = await sb
      .from("website_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return DEFAULT_PUBLIC_SETTINGS;

    // Never expose raw whatsapp_number in public settings payload
    return {
      store_name: data.store_name ?? DEFAULT_PUBLIC_SETTINGS.store_name,
      brand_description:
        data.brand_description ?? DEFAULT_PUBLIC_SETTINGS.brand_description,
      instagram_url: data.instagram_url ?? DEFAULT_PUBLIC_SETTINGS.instagram_url,
      store_address: data.store_address ?? DEFAULT_PUBLIC_SETTINGS.store_address,
      google_maps_url:
        data.google_maps_url ?? DEFAULT_PUBLIC_SETTINGS.google_maps_url,
      opening_hours: data.opening_hours ?? DEFAULT_PUBLIC_SETTINGS.opening_hours,
      fixed_delivery_charge: Number(data.fixed_delivery_charge ?? 60),
      district_delivery_charges:
        (data.district_delivery_charges as Record<string, number>) ?? {},
      free_delivery_enabled: Boolean(data.free_delivery_enabled ?? true),
      free_delivery_threshold: Number(data.free_delivery_threshold ?? 1999),
      store_pickup_info:
        data.store_pickup_info ?? DEFAULT_PUBLIC_SETTINGS.store_pickup_info,
      promo_banners: Array.isArray(data.promo_banners) ? data.promo_banners : [],
      has_whatsapp: Boolean(data.whatsapp_number && String(data.whatsapp_number).trim().length > 0),
    };
  } catch {
    return DEFAULT_PUBLIC_SETTINGS;
  }
}

export async function getWhatsAppBusinessNumber(): Promise<string> {
  if (!isSupabaseConfigured()) return "";
  try {
    const sb = getSupabaseServer();
    const { data } = await sb
      .from("website_settings")
      .select("whatsapp_number")
      .eq("id", 1)
      .maybeSingle();
    return data?.whatsapp_number ? String(data.whatsapp_number).trim() : "";
  } catch {
    return "";
  }
}
