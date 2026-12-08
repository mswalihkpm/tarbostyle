"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  Share2,
  Star,
  X,
} from "lucide-react";
import { Product, ReviewRecord } from "@/lib/types";
import { formatINR, getDiscountPercentage } from "@/lib/format";
import { useStore } from "./StoreProvider";
import WhatsAppButton from "./WhatsAppButton";

export default function ProductDetailClient({
  product,
  reviews,
}: {
  product: Product;
  reviews: ReviewRecord[];
}) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();

  const gallery = useMemo(() => {
    const imgs = (product.images ?? []).map((i) => ({
      url: i.image_url,
      label: i.view_type,
    }));
    if (imgs.length === 0 && product.image_url) {
      imgs.push({ url: product.image_url, label: "front" });
    }
    if (imgs.length === 0) {
      imgs.push({ url: "/sequence/ezgif-frame-001.jpg", label: "front" });
    }
    return imgs;
  }, [product]);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const variants = product.variants ?? [];
  const colors = useMemo(
    () =>
      Array.from(
        new Map(
          variants.map((v) => [
            v.color_name,
            { name: v.color_name, hex: v.color_hex },
          ])
        ).values()
      ),
    [variants]
  );

  const [selectedColor, setSelectedColor] = useState<string>(
    colors[0]?.name ?? ""
  );

  const sizesForColor = useMemo(
    () => variants.filter((v) => v.color_name === selectedColor),
    [variants, selectedColor]
  );

  const [selectedSize, setSelectedSize] = useState<string>(
    sizesForColor.find((v) => v.stock_quantity > 0)?.size ??
      sizesForColor[0]?.size ??
      ""
  );

  const activeVariant = useMemo(
    () =>
      variants.find(
        (v) => v.color_name === selectedColor && v.size === selectedSize
      ) ?? null,
    [variants, selectedColor, selectedSize]
  );

  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Review Form State
  const [revOrderCode, setRevOrderCode] = useState("");
  const [revMobile, setRevMobile] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revStatus, setRevStatus] = useState<string | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  const unitPrice = Number(
    activeVariant?.price_override ?? product.discounted_price
  );
  const discountPct = getDiscountPercentage(product.original_price, unitPrice);
  const maxStock = activeVariant ? activeVariant.stock_quantity : 0;
  const isOutOfStock =
    !product.is_available ||
    !activeVariant ||
    !activeVariant.is_available ||
    maxStock <= 0;

  const wishlisted = isWishlisted(product.id);

  const handleColorChange = (color: string) => {
    setSelectedColor(color);
    const matching = variants.filter((v) => v.color_name === color);
    const firstInStock =
      matching.find((v) => v.stock_quantity > 0)?.size ??
      matching[0]?.size ??
      "";
    setSelectedSize(firstInStock);
    setQuantity(1);
  };

  const handleAddToCart = () => {
    if (isOutOfStock || !activeVariant) return;
    addToCart({
      productId: product.id,
      variantId: activeVariant.id,
      slug: product.slug,
      name: product.name,
      sku: activeVariant.sku || product.sku,
      colorName: activeVariant.color_name,
      colorHex: activeVariant.color_hex,
      size: activeVariant.size,
      price: unitPrice,
      originalPrice: product.original_price,
      quantity,
      imageUrl: gallery[0].url,
      maxStock: activeVariant.stock_quantity,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    setRevStatus(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          orderCode: revOrderCode,
          mobile: revMobile,
          rating: revRating,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevStatus(data.error || "Could not submit review.");
      } else {
        setRevStatus(data.message);
        setRevOrderCode("");
        setRevMobile("");
        setRevComment("");
      }
    } catch {
      setRevStatus("Network error while submitting review.");
    } finally {
      setRevSubmitting(false);
    }
  };

  const shareMessage = `Check out ${product.name} (${formatINR(
    unitPrice
  )}) from THE VOTEX MEN! SKU: ${product.sku}`;

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Multi-View Image Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-20 shrink-0">
            {gallery.map((img, idx) => (
              <button
                key={`${img.url}-${idx}`}
                type="button"
                onClick={() => setActiveImgIdx(idx)}
                className={`relative aspect-[3/4] w-16 sm:w-full border overflow-hidden shrink-0 ${
                  idx === activeImgIdx ? "border-black" : "border-neutral-200"
                }`}
              >
                <img
                  src={img.url}
                  alt={`${product.name} ${img.label}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>

          <div className="relative flex-1 aspect-[3/4] bg-neutral-100 border border-neutral-200 overflow-hidden">
            <img
              src={gallery[activeImgIdx]?.url}
              alt={product.name}
              onClick={() => setZoomed((z) => !z)}
              className={`h-full w-full object-cover cursor-zoom-in transition-transform duration-300 ${
                zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
              }`}
            />

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImgIdx(
                      (i) => (i - 1 + gallery.length) % gallery.length
                    )
                  }
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/85 text-black hover:bg-black hover:text-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImgIdx((i) => (i + 1) % gallery.length)
                  }
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/85 text-black hover:bg-black hover:text-white transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setFullscreen(true)}
              aria-label="Fullscreen image"
              className="absolute bottom-3 right-3 p-2.5 bg-white/90 text-black hover:bg-black hover:text-white transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Product Info & Variant Selection */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="border-b border-neutral-200 pb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
              {product.category?.name || "THE VOTEX MEN"} · SKU {product.sku}
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-medium tracking-tight text-black">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-black">
                {formatINR(unitPrice)}
              </span>
              {product.original_price > unitPrice && (
                <>
                  <span className="text-sm text-neutral-400 line-through">
                    {formatINR(product.original_price)}
                  </span>
                  <span className="px-2 py-0.5 bg-black text-white text-[10px] font-semibold uppercase tracking-[0.14em]">
                    {discountPct}% OFF
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Colour Selector */}
          {colors.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium uppercase tracking-[0.16em] mb-3">
                Colour: <span className="text-neutral-600">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleColorChange(c.name)}
                    className={`flex items-center gap-2 px-3.5 py-2 border text-xs transition-colors ${
                      selectedColor === c.name
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-black hover:border-black"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-neutral-300"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {sizesForColor.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium uppercase tracking-[0.16em]">
                  Size: <span className="text-neutral-600">{selectedSize}</span>
                </p>
                {activeVariant && (
                  <span className="text-[11px] text-neutral-500">
                    {activeVariant.stock_quantity > 0
                      ? `${activeVariant.stock_quantity} in stock`
                      : "OUT OF STOCK"}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {sizesForColor.map((v) => {
                  const unavailable = !v.is_available || v.stock_quantity <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedSize(v.size);
                        setQuantity(1);
                      }}
                      className={`min-w-[48px] px-3.5 py-2.5 border text-xs font-medium uppercase transition-colors ${
                        selectedSize === v.size
                          ? "border-black bg-black text-white"
                          : "border-neutral-300 bg-white text-black hover:border-black"
                      } ${unavailable ? "opacity-45 line-through" : ""}`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-neutral-300">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={isOutOfStock}
                  className="px-3.5 py-3 text-sm hover:bg-neutral-100 disabled:opacity-40"
                >
                  −
                </button>
                <span className="px-4 text-xs font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))
                  }
                  disabled={isOutOfStock}
                  className="px-3.5 py-3 text-sm hover:bg-neutral-100 disabled:opacity-40"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className="flex-1 py-3.5 bg-black text-white text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-600 transition-colors"
              >
                {isOutOfStock
                  ? "OUT OF STOCK"
                  : addedFeedback
                  ? "Added to Cart"
                  : "Add to Cart"}
              </button>

              <button
                type="button"
                onClick={() =>
                  toggleWishlist({
                    productId: product.id,
                    slug: product.slug,
                    name: product.name,
                    originalPrice: product.original_price,
                    discountedPrice: unitPrice,
                    imageUrl: gallery[0].url,
                  })
                }
                aria-label="Toggle Wishlist"
                className="p-3.5 border border-neutral-300 hover:border-black transition-colors"
              >
                <Heart
                  className="w-4 h-4"
                  fill={wishlisted ? "currentColor" : "none"}
                />
              </button>
            </div>

            <WhatsAppButton
              message={shareMessage}
              label="Share / Inquire via WhatsApp"
              className="w-full inline-flex items-center justify-center gap-2 py-3 border border-black text-black text-xs font-medium uppercase tracking-[0.16em] hover:bg-black hover:text-white transition-colors"
            />
          </div>

          {product.description && (
            <div className="mt-8 border-t border-neutral-200 pt-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] mb-2">
                Product Details
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Verified Customer Reviews */}
      <section className="mt-16 border-t border-neutral-200 pt-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <h2 className="text-xl font-medium tracking-tight mb-6">
            Verified Customer Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <p className="text-sm text-neutral-500 border border-neutral-200 p-6">
              No approved reviews yet for this product.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="border border-neutral-200 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {r.customer_name}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5"
                          fill={i < r.rating ? "currentColor" : "none"}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-neutral-700">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmitReview}
            className="border border-neutral-200 p-6 bg-neutral-50 space-y-4"
          >
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em]">
              Write a Verified Review
            </h3>
            <p className="text-xs text-neutral-500">
              Enter the Order ID and Mobile Number from your completed purchase.
              Reviews appear after admin approval.
            </p>

            <input
              type="text"
              required
              value={revOrderCode}
              onChange={(e) => setRevOrderCode(e.target.value)}
              placeholder="Order ID (e.g. VTX-2026-000001)"
              className="w-full px-3 py-2.5 text-xs border border-neutral-300 bg-white"
            />
            <input
              type="tel"
              required
              value={revMobile}
              onChange={(e) => setRevMobile(e.target.value)}
              placeholder="Checkout Mobile Number"
              className="w-full px-3 py-2.5 text-xs border border-neutral-300 bg-white"
            />
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] mb-1">
                Rating
              </label>
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-xs border border-neutral-300 bg-white"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share your fit and fabric experience..."
              className="w-full px-3 py-2.5 text-xs border border-neutral-300 bg-white"
            />
            <button
              type="submit"
              disabled={revSubmitting}
              className="w-full py-3 bg-black text-white text-xs font-medium uppercase tracking-[0.16em] hover:bg-neutral-800 disabled:opacity-50"
            >
              {revSubmitting ? "Submitting..." : "Submit Review"}
            </button>
            {revStatus && (
              <p className="text-xs text-neutral-700 pt-1">{revStatus}</p>
            )}
          </form>
        </div>
      </section>

      {/* Fullscreen Lightbox */}
      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Close fullscreen"
            className="absolute top-5 right-5 p-2 text-white hover:opacity-70"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={gallery[activeImgIdx]?.url}
            alt={product.name}
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}
    </div>
  );
}
