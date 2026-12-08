import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { getPublicSettings } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const settings = await getPublicSettings();

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-10">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Customer Concierge
          </p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-medium tracking-tight">
            Contact Us
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
          <div className="border border-neutral-200 p-7 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
              Store Address &amp; Hours
            </h2>
            <p className="text-sm font-medium">{settings.store_address}</p>
            <p className="text-xs text-neutral-600">{settings.opening_hours}</p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs font-medium uppercase tracking-[0.16em]">
              <a
                href={settings.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Open Google Maps
              </a>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Instagram
              </a>
            </div>
          </div>

          <div className="border border-neutral-200 p-7 bg-neutral-50 flex flex-col justify-between space-y-5">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                Direct Support
              </h2>
              <p className="mt-2 text-sm text-neutral-700">
                Reach our styling and order support team directly on WhatsApp.
              </p>
            </div>
            <WhatsAppButton
              message="Hello THE VOTEX MEN, I need assistance with an order or product."
              label="Start WhatsApp Chat"
            />
          </div>
        </div>
      </main>
      <Footer settings={settings} />
    </div>
  );
}
