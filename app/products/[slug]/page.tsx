import React from "react";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductDetailClient from "@/components/ProductDetailClient";
import { getApprovedReviews, getProductBySlug } from "@/lib/storefront-data";
import { getPublicSettings } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const [settings, product] = await Promise.all([
    getPublicSettings(),
    getProductBySlug(params.slug),
  ]);

  if (!product) {
    notFound();
  }

  const reviews = await getApprovedReviews(product.id);

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      <Navbar />
      <main className="flex-1">
        <ProductDetailClient product={product} reviews={reviews} />
      </main>
      <Footer settings={settings} />
    </div>
  );
}
