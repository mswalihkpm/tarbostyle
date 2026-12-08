import React from "react";
import Link from "next/link";
import LookbookCanvas from "@/components/LookbookCanvas";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import WhatsAppButton from "@/components/WhatsAppButton";
import {
  getApprovedReviews,
  getProductsCatalog,
  getVisibleCategories,
} from "@/lib/storefront-data";
import { getPublicSettings } from "@/lib/supabase-server";
import { ArrowRight, Star } from "lucide-react";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function HomePage() {
  const [settings, categories, allProducts, reviews] = await Promise.all([
    getPublicSettings(),
    getVisibleCategories(),
    getProductsCatalog(),
    getApprovedReviews(),
  ]);

  const newArrivals = allProducts.filter((p) => p.is_new_arrival).slice(0, 10);
  const bestSellers = allProducts.filter((p) => p.is_best_seller).slice(0, 10);
  const featured = allProducts.filter((p) => p.is_featured).slice(0, 10);

  const fallbackProducts = allProducts.slice(0, 10);
  const displayNewArrivals = newArrivals.length > 0 ? newArrivals : fallbackProducts;
  const displayBestSellers = bestSellers.length > 0 ? bestSellers : fallbackProducts;
  const displayFeatured = featured.length > 0 ? featured : fallbackProducts;

  const activeBanners = (settings.promo_banners ?? []).filter((b) => b.active);

  return (
    <div className="min-h-screen bg-white text-black">
      <Navbar transparentOnTop />

      {/* 1. Preserved 500vh Scroll-Linked Video Animation + Category Circles */}
      <LookbookCanvas categories={categories} />

      {/* Immediately after the video animation: Homepage Product Sections */}
      <main id="shop-collection" className="bg-white">
        {/* 2. New Arrivals (5 per row desktop, 2 per row mobile) */}
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20 border-b border-neutral-200">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                Latest Drops
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight">
                New Arrivals
              </h2>
            </div>
            <Link
              href="/new-arrivals"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] hover:opacity-65"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {displayNewArrivals.length === 0 ? (
            <div className="border border-dashed border-neutral-300 py-14 text-center text-sm text-neutral-500">
              Products added in the Admin Dashboard will appear here automatically.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
              {displayNewArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* 3. Shop by Category */}
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20 border-b border-neutral-200">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                Curated Wardrobe
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] hover:opacity-65"
            >
              <span>All Categories</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {categories.length === 0 ? (
            <div className="border border-dashed border-neutral-300 py-12 text-center text-sm text-neutral-500">
              Run the Supabase migration to seed and manage dynamic categories.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories?category=${encodeURIComponent(cat.slug || cat.id)}`}
                  className="group relative aspect-[4/3] overflow-hidden border border-neutral-200 bg-neutral-100 flex items-end p-4 hover:border-black transition-colors"
                >
                  {cat.image_url && (
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="relative z-10 flex items-center justify-between w-full text-white">
                    <span className="text-xs sm:text-sm font-medium uppercase tracking-[0.14em]">
                      {cat.name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-80 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 4. Best Sellers */}
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20 border-b border-neutral-200">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                Most Requested
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight">
                Best Sellers
              </h2>
            </div>
            <Link
              href="/categories?bestSeller=true"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] hover:opacity-65"
            >
              <span>Shop Best Sellers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {displayBestSellers.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
              {displayBestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* 5. Featured Products */}
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20 border-b border-neutral-200">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                Editorial Picks
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight">
                Featured Products
              </h2>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] hover:opacity-65"
            >
              <span>Explore Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {displayFeatured.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
              {displayFeatured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* 6. Special Offers / Promotional Banners */}
        <section className="bg-black text-white">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                  Seasonal Offers
                </p>
                <h2 className="mt-1 text-2xl sm:text-4xl font-medium tracking-tight">
                  Special Offers &amp; Privileges
                </h2>
              </div>
              <Link
                href="/categories?discounted=true"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-black text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-200 transition-colors self-start"
              >
                <span>Shop Offers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {activeBanners.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeBanners.map((banner) => (
                  <div
                    key={banner.id}
                    className="border border-neutral-800 p-8 flex flex-col justify-between bg-neutral-950"
                  >
                    <div>
                      {banner.badge && (
                        <span className="inline-block px-2.5 py-1 bg-white text-black text-[10px] font-semibold uppercase tracking-[0.18em] mb-4">
                          {banner.badge}
                        </span>
                      )}
                      <h3 className="text-xl sm:text-2xl font-medium tracking-tight">
                        {banner.title}
                      </h3>
                      <p className="mt-2 text-sm text-neutral-400">
                        {banner.subtitle}
                      </p>
                    </div>
                    {banner.link && (
                      <Link
                        href={banner.link}
                        className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-white hover:opacity-75"
                      >
                        <span>Explore Offer</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="border border-neutral-800 p-7 bg-neutral-950">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                    KERALA DELIVERY
                  </span>
                  <h3 className="mt-3 text-lg font-medium">
                    Free Delivery Above ₹{settings.free_delivery_threshold}
                  </h3>
                  <p className="mt-2 text-xs text-neutral-400">
                    Complimentary doorstep Cash on Delivery across all 14 districts of Kerala.
                  </p>
                </div>
                <div className="border border-neutral-800 p-7 bg-neutral-950">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                    STORE PICKUP
                  </span>
                  <h3 className="mt-3 text-lg font-medium">
                    Zero Delivery Fee on Studio Pickup
                  </h3>
                  <p className="mt-2 text-xs text-neutral-400">
                    Reserve online, confirm via WhatsApp, and collect directly from our studio.
                  </p>
                </div>
                <div className="border border-neutral-800 p-7 bg-neutral-950">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                    DIRECT CONCIERGE
                  </span>
                  <h3 className="mt-3 text-lg font-medium">
                    Instant WhatsApp Order Assistance
                  </h3>
                  <p className="mt-2 text-xs text-neutral-400">
                    No account or login required. Seamless Cash on Delivery checkout.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 7. Customer Reviews */}
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20 border-b border-neutral-200">
          <div className="mb-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
              Verified Buyers
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight">
              Customer Reviews
            </h2>
          </div>

          {reviews.length === 0 ? (
            <div className="border border-neutral-200 p-8 text-center text-sm text-neutral-500">
              Verified customer reviews approved by our team will appear here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 6).map((rev) => (
                <div
                  key={rev.id}
                  className="border border-neutral-200 p-6 flex flex-col justify-between bg-white"
                >
                  <div>
                    <div className="flex items-center gap-1 mb-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5 text-black"
                          fill={i < rev.rating ? "currentColor" : "none"}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-neutral-800 leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
                    <span className="font-medium text-black">
                      {rev.customer_name}
                    </span>
                    <span>Verified Purchase</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 8. About THE VOTEX MEN */}
        <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                The Brand
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-medium tracking-tight">
                About {settings.store_name}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl">
                {settings.brand_description}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/about"
                  className="px-6 py-3 bg-black text-white text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 transition-colors"
                >
                  Our Story
                </Link>
                <WhatsAppButton
                  message="Hello THE VOTEX MEN, I would like to connect with your styling team."
                  label="WhatsApp Concierge"
                  className="inline-flex items-center gap-2 px-6 py-3 border border-black text-black text-xs font-medium uppercase tracking-[0.18em] hover:bg-black hover:text-white transition-colors"
                />
              </div>
            </div>

            <div className="border border-neutral-200 p-8 bg-neutral-50">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                Studio Address
              </p>
              <p className="mt-2 text-sm font-medium text-black">
                {settings.store_address}
              </p>
              <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                Opening Hours
              </p>
              <p className="mt-1 text-sm text-neutral-700">
                {settings.opening_hours}
              </p>
              <div className="mt-6 flex items-center gap-4 text-xs font-medium uppercase tracking-[0.16em]">
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:opacity-65"
                >
                  Google Maps
                </a>
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:opacity-65"
                >
                  Instagram
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
