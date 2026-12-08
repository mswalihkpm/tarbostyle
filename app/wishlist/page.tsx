"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useStore } from "@/components/StoreProvider";
import { formatINR } from "@/lib/format";
import { PublicSettings } from "@/lib/types";
import { DEFAULT_PUBLIC_SETTINGS } from "@/lib/constants";

export default function WishlistPage() {
  const { wishlist, removeFromWishlist } = useStore();
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => setSettings(d))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-8 py-10 sm:py-14">
        <div className="border-b border-neutral-200 pb-5 mb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Saved Pieces
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">Wishlist</h1>
        </div>

        {wishlist.length === 0 ? (
          <div className="border border-neutral-200 py-16 text-center">
            <p className="text-sm text-neutral-600">Your wishlist is empty.</p>
            <Link
              href="/categories"
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-black text-white text-xs font-medium uppercase tracking-[0.18em]"
            >
              <span>Explore Collection</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {wishlist.map((item) => (
              <div
                key={item.productId}
                className="border border-neutral-200 flex flex-col bg-white"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="aspect-[3/4] bg-neutral-100 overflow-hidden"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-xs sm:text-sm font-medium line-clamp-1 hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-xs font-semibold">
                      {formatINR(item.discountedPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      className="flex-1 py-2 bg-black text-white text-center text-[10px] font-medium uppercase tracking-[0.14em]"
                    >
                      Select Size
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(item.productId)}
                      aria-label="Remove from wishlist"
                      className="p-2 border border-neutral-300 hover:border-black"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer settings={settings} />
    </div>
  );
}
