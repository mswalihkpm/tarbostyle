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

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, clearCart } = useStore();
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => setSettings(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cart.length === 0) return;
    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.items)) {
          const map: Record<string, boolean> = {};
          data.items.forEach((it: { variantId: string; available: boolean }) => {
            map[it.variantId] = it.available;
          });
          setAvailabilityMap(map);
        }
      })
      .catch(() => {});
  }, [cart]);

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const qualifiesFree =
    settings.free_delivery_enabled && subtotal >= settings.free_delivery_threshold;
  const estDelivery = cart.length === 0 || qualifiesFree ? 0 : settings.fixed_delivery_charge;
  const estTotal = subtotal + estDelivery;

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-8 py-10 sm:py-14">
        <div className="flex items-end justify-between border-b border-neutral-200 pb-5 mb-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
              THE VOTEX MEN
            </p>
            <h1 className="mt-1 text-3xl font-medium tracking-tight">
              Shopping Cart
            </h1>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs uppercase tracking-[0.16em] text-neutral-500 hover:text-black"
            >
              Clear Cart
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="border border-neutral-200 py-16 text-center">
            <p className="text-sm text-neutral-600">Your shopping cart is empty.</p>
            <Link
              href="/categories"
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-black text-white text-xs font-medium uppercase tracking-[0.18em]"
            >
              <span>Browse Collection</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 divide-y divide-neutral-200 border-t border-b border-neutral-200">
              {cart.map((item) => {
                const isAvail = availabilityMap[item.variantId] !== false;
                return (
                  <div
                    key={item.variantId}
                    className="py-5 flex gap-4 sm:gap-6 items-start"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      className="w-20 sm:w-24 aspect-[3/4] bg-neutral-100 shrink-0 overflow-hidden border border-neutral-200"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          className="text-sm font-medium text-black hover:underline"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.variantId)}
                          aria-label="Remove item"
                          className="text-neutral-400 hover:text-black"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="mt-1 text-xs text-neutral-500">
                        {item.colorName} · Size {item.size} · SKU {item.sku}
                      </p>

                      {!isAvail && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 uppercase">
                          Currently Out of Stock — Remove to proceed
                        </p>
                      )}

                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex items-center border border-neutral-300">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity - 1)
                            }
                            className="px-3 py-1.5 text-xs hover:bg-neutral-100"
                          >
                            −
                          </button>
                          <span className="px-3 text-xs tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity + 1)
                            }
                            className="px-3 py-1.5 text-xs hover:bg-neutral-100"
                          >
                            +
                          </button>
                        </div>

                        <span className="text-sm font-semibold">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4">
              <div className="border border-neutral-200 p-6 bg-neutral-50 space-y-4">
                <h2 className="text-sm font-semibold uppercase tracking-[0.18em]">
                  Order Summary
                </h2>
                <div className="space-y-2 text-xs border-b border-neutral-200 pb-4">
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Subtotal</span>
                    <span className="font-medium">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Estimated Delivery</span>
                    <span className="font-medium">
                      {estDelivery === 0 ? "FREE" : formatINR(estDelivery)}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between text-base font-semibold">
                  <span>Estimated Total</span>
                  <span>{formatINR(estTotal)}</span>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Cash on Delivery (COD) or Store Pickup available at checkout.
                </p>
                <Link
                  href="/checkout"
                  className="block w-full py-3.5 bg-black text-white text-center text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 transition-colors"
                >
                  Proceed to Checkout
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer settings={settings} />
    </div>
  );
}
