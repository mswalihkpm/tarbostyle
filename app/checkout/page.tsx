"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useStore } from "@/components/StoreProvider";
import { formatINR, KERALA_DISTRICTS } from "@/lib/format";
import { PublicSettings } from "@/lib/types";
import { DEFAULT_PUBLIC_SETTINGS } from "@/lib/constants";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, clearCart } = useStore();
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);

  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [altMobile, setAltMobile] = useState("");
  const [houseName, setHouseName] = useState("");
  const [street, setStreet] = useState("");
  const [district, setDistrict] = useState<string>(KERALA_DISTRICTS[6]); // Ernakulam default
  const [stateName, setStateName] = useState("Kerala");
  const [pinCode, setPinCode] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"home_delivery" | "store_pickup">(
    "home_delivery"
  );

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => setSettings(d))
      .catch(() => {});
  }, []);

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);

  let deliveryCharge = 0;
  if (deliveryMethod === "home_delivery") {
    if (
      settings.free_delivery_enabled &&
      afterDiscount >= settings.free_delivery_threshold
    ) {
      deliveryCharge = 0;
    } else {
      const distCharge = settings.district_delivery_charges?.[district];
      deliveryCharge =
        distCharge !== undefined ? Number(distCharge) : settings.fixed_delivery_charge;
    }
  }

  const finalTotal = Math.max(0, afterDiscount + deliveryCharge);

  const handleApplyCoupon = async () => {
    setCouponMessage(null);
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput, subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponMessage(data.error || "Invalid coupon");
    } else {
      setAppliedCoupon({
        code: data.code,
        discountAmount: data.discountAmount,
      });
      setCouponMessage(`Coupon ${data.code} applied (-${formatINR(data.discountAmount)})`);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerMobile,
          altMobile,
          houseName,
          street,
          district,
          state: stateName,
          pinCode,
          deliveryInstructions,
          deliveryMethod,
          couponCode: appliedCoupon?.code || null,
          items: cart.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to place order.");
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(`/order-confirmation/${data.orderCode}`);
    } catch {
      setErrorMsg("Network error while creating order.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-8 py-10 sm:py-14">
        <div className="border-b border-neutral-200 pb-5 mb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Cash on Delivery · No Account Required
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">Checkout</h1>
        </div>

        {cart.length === 0 ? (
          <div className="border border-neutral-200 py-14 text-center text-sm text-neutral-600">
            Your cart is empty. Add products before checking out.
          </div>
        ) : (
          <form
            onSubmit={handleSubmitOrder}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10"
          >
            {/* Left: Customer & Delivery Details */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4">
                  1. Delivery Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("home_delivery")}
                    className={`p-4 border text-left transition-colors ${
                      deliveryMethod === "home_delivery"
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-black"
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                      Home Delivery (Kerala)
                    </p>
                    <p className="mt-1 text-[11px] opacity-80">
                      Cash on Delivery across all 14 districts
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("store_pickup")}
                    className={`p-4 border text-left transition-colors ${
                      deliveryMethod === "store_pickup"
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-black"
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                      Store Pickup (₹0)
                    </p>
                    <p className="mt-1 text-[11px] opacity-80">
                      Collect directly from our flagship studio
                    </p>
                  </button>
                </div>

                {deliveryMethod === "store_pickup" && (
                  <div className="mt-3 p-4 border border-neutral-200 bg-neutral-50 text-xs">
                    <p className="font-semibold">{settings.store_address}</p>
                    <p className="mt-1 text-neutral-600">{settings.store_pickup_info}</p>
                  </div>
                )}
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4">
                  2. Customer Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name *"
                    className="sm:col-span-2 px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={customerMobile}
                    onChange={(e) => setCustomerMobile(e.target.value)}
                    placeholder="Mobile Number (10 digits) *"
                    className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                  />
                  <input
                    type="tel"
                    value={altMobile}
                    onChange={(e) => setAltMobile(e.target.value)}
                    placeholder="Alternate Mobile Number (Optional)"
                    className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                  />
                </div>
              </div>

              {deliveryMethod === "home_delivery" && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4">
                    3. Delivery Address
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      value={houseName}
                      onChange={(e) => setHouseName(e.target.value)}
                      placeholder="House Name / Building *"
                      className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Street / Location *"
                      className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                    />
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="px-3.5 py-3 text-xs border border-neutral-300 bg-white focus:border-black outline-none"
                    >
                      {KERALA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State *"
                      className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="PIN Code *"
                      className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                    />
                    <input
                      type="text"
                      value={deliveryInstructions}
                      onChange={(e) => setDeliveryInstructions(e.target.value)}
                      placeholder="Delivery Instructions (Optional)"
                      className="px-3.5 py-3 text-xs border border-neutral-300 focus:border-black outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right: Order Summary & Coupon */}
            <div className="lg:col-span-5">
              <div className="border border-neutral-200 p-6 bg-neutral-50 space-y-5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">
                  Order Summary ({cart.length} Item{cart.length > 1 ? "s" : ""})
                </h2>

                <div className="divide-y divide-neutral-200 max-h-64 overflow-y-auto">
                  {cart.map((item) => (
                    <div
                      key={item.variantId}
                      className="py-3 flex justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-black">{item.name}</p>
                        <p className="text-neutral-500">
                          {item.colorName} / {item.size} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                <div className="pt-2 border-t border-neutral-200">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon Code"
                      className="flex-1 px-3 py-2 text-xs border border-neutral-300 bg-white uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 bg-black text-white text-[11px] font-medium uppercase tracking-[0.14em]"
                    >
                      Apply
                    </button>
                  </div>
                  {couponMessage && (
                    <p className="mt-1.5 text-[11px] text-neutral-700">
                      {couponMessage}
                    </p>
                  )}
                </div>

                <div className="space-y-2 text-xs border-t border-neutral-200 pt-4">
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Discount</span>
                    <span>−{formatINR(discountAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Delivery Charge</span>
                    <span>
                      {deliveryCharge === 0 ? "FREE" : formatINR(deliveryCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Payment Method</span>
                    <span className="font-medium">Cash on Delivery (COD)</span>
                  </div>
                </div>

                <div className="flex justify-between text-base font-semibold border-t border-neutral-200 pt-4">
                  <span>Final Total</span>
                  <span>{formatINR(finalTotal)}</span>
                </div>

                {errorMsg && (
                  <p className="text-xs text-red-600 font-medium">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 bg-black text-white text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                >
                  {submitting ? "Creating Order..." : "Confirm & Place Order"}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
      <Footer settings={settings} />
    </div>
  );
}
