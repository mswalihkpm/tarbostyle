"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Category, Product } from "@/lib/types";
import ProductCard from "./ProductCard";

interface CatalogBrowserProps {
  initialProducts: Product[];
  categories: Category[];
  initialCategorySlug?: string;
  initialNewArrivalsOnly?: boolean;
  initialBestSellerOnly?: boolean;
  initialDiscountedOnly?: boolean;
  pageTitle?: string;
  pageSubtitle?: string;
}

export default function CatalogBrowser({
  initialProducts,
  categories,
  initialCategorySlug = "",
  initialNewArrivalsOnly = false,
  initialBestSellerOnly = false,
  initialDiscountedOnly = false,
  pageTitle = "All Collections",
  pageSubtitle = "Explore architectural menswear essentials.",
}: CatalogBrowserProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategorySlug);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [maxPrice, setMaxPrice] = useState<number>(20000);
  const [newOnly, setNewOnly] = useState(initialNewArrivalsOnly);
  const [bestOnly, setBestOnly] = useState(initialBestSellerOnly);
  const [discountedOnly, setDiscountedOnly] = useState(initialDiscountedOnly);
  const [sortBy, setSortBy] = useState<
    "latest" | "price_asc" | "price_desc" | "popular"
  >("latest");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) =>
      p.variants?.forEach((v) => {
        if (v.size) set.add(v.size);
      })
    );
    return Array.from(set);
  }, [initialProducts]);

  const allColors = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) =>
      p.variants?.forEach((v) => {
        if (v.color_name) set.add(v.color_name);
      })
    );
    return Array.from(set);
  }, [initialProducts]);

  const filtered = useMemo(() => {
    let list = [...initialProducts];

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.description ?? "").toLowerCase().includes(q)
      );
    }

    if (selectedCategory) {
      const target = selectedCategory.toLowerCase();
      list = list.filter(
        (p) =>
          p.category?.slug?.toLowerCase() === target ||
          p.category_id === selectedCategory
      );
    }

    if (newOnly) list = list.filter((p) => p.is_new_arrival);
    if (bestOnly) list = list.filter((p) => p.is_best_seller);
    if (discountedOnly)
      list = list.filter((p) => p.original_price > p.discounted_price);

    list = list.filter((p) => p.discounted_price <= maxPrice);

    if (selectedSize) {
      list = list.filter((p) =>
        p.variants?.some(
          (v) =>
            v.size.toLowerCase() === selectedSize.toLowerCase() &&
            v.stock_quantity > 0 &&
            v.is_available
        )
      );
    }

    if (selectedColor) {
      list = list.filter((p) =>
        p.variants?.some(
          (v) =>
            v.color_name.toLowerCase() === selectedColor.toLowerCase() &&
            v.stock_quantity > 0 &&
            v.is_available
        )
      );
    }

    if (sortBy === "price_asc") {
      list.sort((a, b) => a.discounted_price - b.discounted_price);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.discounted_price - a.discounted_price);
    } else if (sortBy === "popular") {
      list.sort((a, b) => Number(b.is_best_seller) - Number(a.is_best_seller));
    }

    return list;
  }, [
    initialProducts,
    search,
    selectedCategory,
    selectedSize,
    selectedColor,
    maxPrice,
    newOnly,
    bestOnly,
    discountedOnly,
    sortBy,
  ]);

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setSelectedSize("");
    setSelectedColor("");
    setMaxPrice(20000);
    setNewOnly(false);
    setBestOnly(false);
    setDiscountedOnly(false);
    setSortBy("latest");
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-10 sm:py-14">
      <div className="border-b border-neutral-200 pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            THE VOTEX MEN
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-medium tracking-tight">
            {pageTitle}
          </h1>
          <p className="mt-1.5 text-sm text-neutral-600">{pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or SKU..."
              className="w-full pl-9 pr-3 py-2.5 text-xs border border-neutral-300 focus:border-black outline-none bg-white"
            />
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-black text-xs font-medium uppercase tracking-[0.14em] hover:bg-black hover:text-white transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "latest" | "price_asc" | "price_desc" | "popular"
              )
            }
            className="px-3 py-2.5 text-xs border border-neutral-300 bg-white focus:border-black outline-none"
          >
            <option value="latest">Sort: Latest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Popular Products</option>
          </select>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
        <button
          type="button"
          onClick={() => setSelectedCategory("")}
          className={`shrink-0 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] border transition-colors ${
            selectedCategory === ""
              ? "bg-black text-white border-black"
              : "bg-white text-black border-neutral-300 hover:border-black"
          }`}
        >
          All
        </button>
        {categories.map((c) => {
          const active =
            selectedCategory.toLowerCase() === (c.slug || c.id).toLowerCase();
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCategory(c.slug || c.id)}
              className={`shrink-0 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] border transition-colors ${
                active
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-neutral-300 hover:border-black"
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Expandable Filter Panel */}
      {filtersOpen && (
        <div className="mb-8 border border-neutral-200 bg-neutral-50 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-2">
              Size
            </label>
            <select
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-neutral-300 bg-white"
            >
              <option value="">All Sizes</option>
              {allSizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-2">
              Colour
            </label>
            <select
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-neutral-300 bg-white"
            >
              <option value="">All Colours</option>
              {allColors.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-2">
              Max Price: ₹{maxPrice.toLocaleString("en-IN")}
            </label>
            <input
              type="range"
              min={299}
              max={20000}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-black"
            />
          </div>

          <div className="flex flex-col justify-between gap-2">
            <div className="flex flex-wrap gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newOnly}
                  onChange={(e) => setNewOnly(e.target.checked)}
                  className="accent-black"
                />
                <span>New Arrivals</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bestOnly}
                  onChange={(e) => setBestOnly(e.target.checked)}
                  className="accent-black"
                />
                <span>Best Sellers</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={discountedOnly}
                  onChange={(e) => setDiscountedOnly(e.target.checked)}
                  className="accent-black"
                />
                <span>Discounted</span>
              </label>
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-neutral-600 hover:text-black self-start"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      )}

      {/* Results Grid: 5 per row desktop, 2 per row mobile */}
      <p className="text-xs text-neutral-500 mb-4">
        Showing {filtered.length} product{filtered.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-neutral-300 py-16 text-center">
          <p className="text-sm text-neutral-600">
            No products matched your current filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 px-5 py-2.5 bg-black text-white text-xs uppercase tracking-[0.16em]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
