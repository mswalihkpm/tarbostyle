import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CatalogBrowser from "@/components/CatalogBrowser";
import { getProductsCatalog, getVisibleCategories } from "@/lib/storefront-data";
import { getPublicSettings } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: {
    category?: string;
    bestSeller?: string;
    discounted?: string;
  };
}) {
  const [settings, categories, products] = await Promise.all([
    getPublicSettings(),
    getVisibleCategories(),
    getProductsCatalog(),
  ]);

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1">
        <CatalogBrowser
          initialProducts={products}
          categories={categories}
          initialCategorySlug={searchParams.category || ""}
          initialBestSellerOnly={searchParams.bestSeller === "true"}
          initialDiscountedOnly={searchParams.discounted === "true"}
          pageTitle="Categories & Catalog"
          pageSubtitle="Browse all men's essentials by category, size, colour, and price."
        />
      </main>
      <Footer settings={settings} />
    </div>
  );
}
