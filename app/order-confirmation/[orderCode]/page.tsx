"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { formatINR } from "@/lib/format";
import { OrderItem, OrderRecord, PublicSettings } from "@/lib/types";
import { DEFAULT_PUBLIC_SETTINGS } from "@/lib/constants";

export default function OrderConfirmationPage({
  params,
}: {
  params: { orderCode: string };
}) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [waLoading, setWaLoading] = useState(false);

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => setSettings(d))
      .catch(() => {});

    fetch(`/api/orders/${encodeURIComponent(params.orderCode)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.order) {
          setOrder(data.order);
          setItems(data.items ?? []);
        }
      })
      .finally(() => setLoading(false));
  }, [params.orderCode]);

  const handlePlaceViaWhatsApp = async () => {
    setWaLoading(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(params.orderCode)}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (data.url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
      } else {
        alert(data.error || "WhatsApp business number is not configured.");
      }
    } catch {
      alert("Unable to open WhatsApp right now.");
    } finally {
      setWaLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-8 py-12">
        {loading ? (
          <p className="text-sm text-neutral-500">Loading order details...</p>
        ) : !order ? (
          <div className="border border-neutral-200 p-8 text-center">
            <p className="text-sm text-neutral-600">Order not found.</p>
          </div>
        ) : (
          <div className="border border-neutral-200 p-6 sm:p-10 space-y-7">
            <div className="flex items-start gap-4 border-b border-neutral-200 pb-6">
              <CheckCircle2 className="w-7 h-7 text-black shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                  {order.status}
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight">
                  Order {order.order_code}
                </h1>
                <p className="mt-1.5 text-xs text-neutral-600">
                  Your order is saved. Click below to send your order confirmation
                  via WhatsApp.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceViaWhatsApp}
              disabled={waLoading}
              className="w-full py-4 bg-black text-white flex items-center justify-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] hover:bg-neutral-800 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {waLoading ? "Preparing WhatsApp..." : "PLACE ORDER VIA WHATSAPP"}
              </span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-neutral-50 p-5 border border-neutral-200">
              <div>
                <p className="text-neutral-500 uppercase tracking-[0.14em] text-[10px]">
                  Customer
                </p>
                <p className="mt-1 font-medium">{order.customer_name}</p>
                <p className="text-neutral-600">{order.customer_mobile}</p>
              </div>
              <div>
                <p className="text-neutral-500 uppercase tracking-[0.14em] text-[10px]">
                  Delivery &amp; Payment
                </p>
                <p className="mt-1 font-medium">
                  {order.delivery_method === "store_pickup"
                    ? "Store Pickup"
                    : `${order.house_name}, ${order.street}, ${order.district} (${order.pin_code})`}
                </p>
                <p className="text-neutral-600">Cash on Delivery (COD)</p>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] mb-3">
                Ordered Products
              </h2>
              <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex justify-between text-xs gap-4"
                  >
                    <div>
                      <p className="font-medium">{item.product_name}</p>
                      <p className="text-neutral-500">
                        Size: {item.size} · Colour: {item.color_name} · Qty:{" "}
                        {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatINR(item.unit_price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-neutral-600">Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Discount</span>
                <span>−{formatINR(order.discount_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Delivery Charge</span>
                <span>{formatINR(order.delivery_charge)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold border-t border-neutral-200 pt-3">
                <span>Final Amount</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/track-order"
                className="px-5 py-2.5 border border-black text-xs font-medium uppercase tracking-[0.16em] hover:bg-black hover:text-white transition-colors"
              >
                Track Order
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-neutral-600 hover:text-black"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </main>
      <Footer settings={settings} />
    </div>
  );
}
