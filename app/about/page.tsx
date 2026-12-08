import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { getPublicSettings } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const settings = await getPublicSettings();

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-10">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Brand Identity
          </p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-medium tracking-tight">
            About {settings.store_name}
          </h1>
        </div>

        <p className="text-base sm:text-lg text-neutral-700 leading-relaxed">
          {settings.brand_description}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border border-neutral-200 p-6 sm:p-8 bg-neutral-50">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
              Flagship Location
            </h2>
            <p className="mt-2 text-sm font-medium">{settings.store_address}</p>
            <p className="mt-2 text-xs text-neutral-600">{settings.opening_hours}</p>
          </div>
          <div className="flex flex-col justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-xs font-medium uppercase tracking-[0.16em]">
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Instagram
              </a>
              <a
                href={settings.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Google Maps
              </a>
            </div>
            <WhatsAppButton
              message="Hello THE VOTEX MEN, I would like to know more about your brand and collection."
              label="Connect via WhatsApp"
            />
          </div>
        </div>
      </main>
      <Footer settings={settings} />
    </div>
  );
}
