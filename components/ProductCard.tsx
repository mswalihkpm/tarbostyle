"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Product } from "@/lib/types";
import { formatINR, getDiscountPercentage } from "@/lib/format";
import { useStore } from "./StoreProvider";

export default function ProductCard({ product }: { product: Product }) {
  const { toggleWishlist, isWishlisted } = useStore();
  const wishlisted = isWishlisted(product.id);

  const primaryImage =
    product.images?.[0]?.image_url ||
    product.image_url ||
    "/sequence/ezgif-frame-001.jpg";

  const totalStock = (product.variants ?? []).reduce(
    (sum, v) => sum + (v.is_available ? v.stock_quantity : 0),
    0
  );
  const isOutOfStock =
    !product.is_available ||
    (product.variants && product.variants.length > 0 && totalStock === 0);

  const discountPct = getDiscountPercentage(
    product.original_price,
    product.discounted_price
  );

  // Deduplicate colours
  const uniqueColors = Array.from(
    new Map(
      (product.variants ?? []).map((v) => [
        v.color_name,
        { name: v.color_name, hex: v.color_hex },
      ])
    ).values()
  );

  return (
    <div className="group flex flex-col bg-white border border-neutral-200 hover:border-black transition-colors duration-200">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-100">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105 ${
              isOutOfStock ? "opacity-60 grayscale" : ""
            }`}
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 pointer-events-none">
          {isOutOfStock ? (
            <span className="px-2 py-0.5 bg-black text-white text-[9px] font-semibold uppercase tracking-[0.16em]">
              OUT OF STOCK
            </span>
          ) : (
            <>
              {product.is_new_arrival && (
                <span className="px-2 py-0.5 bg-black text-white text-[9px] font-semibold uppercase tracking-[0.16em]">
                  NEW
                </span>
              )}
              {product.is_best_seller && (
                <span className="px-2 py-0.5 bg-white text-black border border-black text-[9px] font-semibold uppercase tracking-[0.16em]">
                  BEST SELLER
                </span>
              )}
              {discountPct > 0 && (
                <span className="px-2 py-0.5 bg-neutral-900 text-white text-[9px] font-semibold uppercase tracking-[0.16em]">
                  -{discountPct}%
                </span>
              )}
            </>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={() =>
            toggleWishlist({
              productId: product.id,
              slug: product.slug,
              name: product.name,
              originalPrice: product.original_price,
              discountedPrice: product.discounted_price,
              imageUrl: primaryImage,
            })
          }
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 text-black hover:bg-black hover:text-white transition-colors"
        >
          <Heart
            className="w-3.5 h-3.5"
            fill={wishlisted ? "currentColor" : "none"}
          />
        </button>
      </div>

      <Link
        href={`/products/${product.slug}`}
        className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2"
      >
        <div>
          <h3 className="text-xs sm:text-sm font-medium text-neutral-900 line-clamp-1">
            {product.name}
          </h3>

          {uniqueColors.length > 0 && (
            <div className="mt-1.5 flex items-center gap-1.5">
              {uniqueColors.slice(0, 5).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="h-2.5 w-2.5 rounded-full border border-neutral-300"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-baseline gap-2 pt-1">
          <span className="text-xs sm:text-sm font-semibold text-black">
            {formatINR(product.discounted_price)}
          </span>
          {product.original_price > product.discounted_price && (
            <span className="text-[11px] text-neutral-400 line-through">
              {formatINR(product.original_price)}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
