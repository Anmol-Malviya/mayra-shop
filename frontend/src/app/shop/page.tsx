import { Suspense } from "react";
import type { Metadata } from "next";
import { fetchCategories, fetchCollections, fetchProductsWithMeta } from "@/lib/api";
import { Navbar } from "@/components/showroom/Navbar";
import { ShopCatalog } from "@/components/shop/ShopCatalog";

export const metadata: Metadata = {
  title: "Shop Men's Ethnic Wear",
  description:
    "Browse the MAYRA ETHNIC collection of men's kurtas, festive wear, and wedding outfits. Filter by category, collection, and availability.",
};

export const dynamic = "force-dynamic";

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const raw = await searchParams;
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" && value.trim()) {
      query[key] = value.trim();
    }
  }

  const [{ items, meta }, categories, collections] = await Promise.all([
    fetchProductsWithMeta(query),
    fetchCategories(),
    fetchCollections(),
  ]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">Loading catalogue...</div>}>
        <ShopCatalog products={items} meta={meta} categories={categories} collections={collections} />
      </Suspense>
    </div>
  );
}
