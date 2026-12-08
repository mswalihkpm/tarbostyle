"use client";

import React, { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { formatINR } from "@/lib/format";
import { OrderItem, OrderRecord, PublicSettings } from "@/lib/types";
import { DEFAULT_PUBLIC_SETTINGS } from "@/lib/constants";

interface HistoryEntry {
  id: string;
  new_status: string;
  note?: string;
  created_at: string;
}

export default function TrackOrderPage() {
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [orderCode, setOrderCode] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  // Cancellation modal/panel
  const [showCancelPanel, setShowCancelPanel] = useState(false);
  const [selectedCancelItems, setSelectedCancelItems] = useState<
    Record<string, number>
  >({});
  const [cancelReason, setCancelReason] = useState("");
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => setSettings(d))
      .catch(() => {});
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setOrder(null);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderCode, mobile }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Order not found");
      } else {
        setOrder(data.order);
        setItems(data.items ?? []);
        setHistory(data.history ?? []);
      }
    } catch {
      setErrorMsg("Unable to fetch order status.");
    } finally {
      setLoading(false);
    }
  };

  const toggleCancelItem = (item: OrderItem) => {
    const eligible = Math.max(0, item.quantity - (item.cancelled_quantity ?? 0));
    if (eligible <= 0) return;
    setSelectedCancelItems((prev) => {
      const copy = { ...prev };
      if (copy[item.id]) {
        delete copy[item.id];
      } else {
        copy[item.id] = eligible;
      }
      return copy;
    });
  };

  const handleRequestCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    const reqItems = Object.entries(selectedCancelItems).map(
      ([orderItemId, quantity]) => ({ orderItemId, quantity })
    );
    if (reqItems.length === 0) {
      setCancelMessage("Please select at least one product to cancel.");
      return;
    }

    setCancelSubmitting(true);
    setCancelMessage(null);
    try {
      const res = await fetch("/api/orders/cancel-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: order.order_code,
          mobile,
          reason: cancelReason,
          items: reqItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCancelMessage(data.error || "Could not submit cancellation request.");
      } else {
        setCancelMessage(
          "Cancellation request recorded. Opening WhatsApp to notify our team..."
        );
        if (data.whatsappUrl) {
          window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
        }
        setShowCancelPanel(false);
      }
    } catch {
      setCancelMessage("Network error.");
    } finally {
      setCancelSubmitting(false);
    }
  };

  const canRequestCancel =
    order && !["DELIVERED", "CANCELLED", "REJECTED"].includes(order.status);

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-8 py-10 sm:py-14">
        <div className="border-b border-neutral-200 pb-5 mb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            No Account Required
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">
            Track &amp; Manage Order
          </h1>
        </div>

        <form
          onSubmit={handleTrack}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10"
        >
          <input
            type="text"
            required
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value)}
            placeholder="Order ID (e.g. VTX-2026-000001)"
            className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none uppercase"
          />
          <input
            type="tel"
            required
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="Checkout Mobile Number"
            className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="py-3 bg-black text-white text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 disabled:opacity-50"
          >
            {loading ? "Searching..." : "Track Order"}
          </button>
        </form>

        {errorMsg && (
          <p className="text-xs text-red-600 font-medium mb-6">{errorMsg}</p>
        )}

        {order && (
          <div className="border border-neutral-200 p-6 sm:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                  Order ID · {new Date(order.created_at).toLocaleDateString()}
                </p>
                <h2 className="mt-1 text-2xl font-medium">{order.order_code}</h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Customer: {order.customer_name} · Total:{" "}
                  <span className="font-semibold text-black">
                    {formatINR(order.total_amount)}
                  </span>{" "}
                  ({order.payment_method})
                </p>
              </div>
              <span className="self-start px-3.5 py-1.5 bg-black text-white text-[11px] font-semibold uppercase tracking-[0.16em]">
                {order.status}
              </span>
            </div>

            {/* Status Timeline */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4">
                Order Status Timeline
              </h3>
              <div className="space-y-3 border-l border-neutral-300 pl-4">
                {history.map((h) => (
                  <div key={h.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-black" />
                    <p className="text-xs font-semibold">{h.new_status}</p>
                    {h.note && (
                      <p className="text-[11px] text-neutral-600">{h.note}</p>
                    )}
                    <p className="text-[10px] text-neutral-400">
                      {new Date(h.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Ordered Items */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] mb-3">
                Ordered Items
              </h3>
              <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
                {items.map((it) => (
                  <div key={it.id} className="py-3 flex justify-between text-xs">
                    <div>
                      <p className="font-medium">{it.product_name}</p>
                      <p className="text-neutral-500">
                        {it.color_name} · Size {it.size} · Qty: {it.quantity}
                        {it.cancelled_quantity > 0 &&
                          ` (${it.cancelled_quantity} cancelled)`}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatINR(it.unit_price * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Request Cancellation */}
            {canRequestCancel && (
              <div className="pt-2">
                {!showCancelPanel ? (
                  <button
                    type="button"
                    onClick={() => setShowCancelPanel(true)}
                    className="px-6 py-3 border border-black text-black text-xs font-medium uppercase tracking-[0.18em] hover:bg-black hover:text-white transition-colors"
                  >
                    REQUEST CANCELLATION
                  </button>
                ) : (
                  <form
                    onSubmit={handleRequestCancellation}
                    className="border border-neutral-300 bg-neutral-50 p-5 space-y-4"
                  >
                    <h4 className="text-xs font-semibold uppercase tracking-[0.18em]">
                      Select Products to Cancel (Customer: {order.customer_name})
                    </h4>

                    <div className="space-y-2">
                      {items.map((it) => {
                        const eligible = Math.max(
                          0,
                          it.quantity - (it.cancelled_quantity ?? 0)
                        );
                        if (eligible <= 0) return null;
                        const checked = Boolean(selectedCancelItems[it.id]);
                        return (
                          <div
                            key={it.id}
                            className="flex items-center justify-between gap-3 bg-white p-3 border border-neutral-200 text-xs"
                          >
                            <label className="flex items-center gap-2.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCancelItem(it)}
                                className="accent-black"
                              />
                              <span>
                                {it.product_name} ({it.color_name} / {it.size})
                              </span>
                            </label>
                            {checked && (
                              <input
                                type="number"
                                min={1}
                                max={eligible}
                                value={selectedCancelItems[it.id]}
                                onChange={(e) =>
                                  setSelectedCancelItems((prev) => ({
                                    ...prev,
                                    [it.id]: Math.min(
                                      eligible,
                                      Math.max(1, Number(e.target.value))
                                    ),
                                  }))
                                }
                                className="w-16 px-2 py-1 border border-neutral-300 text-center"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <textarea
                      required
                      rows={3}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Reason for cancellation *"
                      className="w-full px-3 py-2.5 text-xs border border-neutral-300 bg-white"
                    />

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={cancelSubmitting}
                        className="inline-flex items-center gap-2 px-5 py-3 bg-black text-white text-xs font-medium uppercase tracking-[0.16em]"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>
                          {cancelSubmitting
                            ? "Submitting..."
                            : "Submit & Open WhatsApp"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCancelPanel(false)}
                        className="px-4 py-3 text-xs uppercase tracking-[0.16em] text-neutral-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {cancelMessage && (
              <p className="text-xs font-medium text-neutral-800">{cancelMessage}</p>
            )}
          </div>
        )}
      </main>
      <Footer settings={settings} />
    </div>
  );
}
