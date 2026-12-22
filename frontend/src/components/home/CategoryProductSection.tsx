"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/shop/ProductCard";

interface CategoryProductSectionProps {
  categorySlug: string;
  categoryLabel: string;
  products: Product[];
  loading: boolean;
  onExit: () => void;
}

type SortOption = "popularity" | "price_asc" | "price_desc" | "newest";

export function CategoryProductSection({
  categorySlug,
  categoryLabel,
  products,
  loading,
  onExit,
}: CategoryProductSectionProps) {
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedFabric, setSelectedFabric] = useState("");
  const [sort, setSort] = useState<SortOption>("popularity");

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const c of p.colors ?? []) {
        if (c.trim()) set.add(c.trim());
      }
    }
    return [...set].sort();
  }, [products]);

  const availableFabrics = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.fabric?.trim()) set.add(p.fabric.trim());
    }
    return [...set].sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (selectedColor && !(p.colors ?? []).some((c) => c.toLowerCase() === selectedColor.toLowerCase())) {
        return false;
      }
      if (selectedFabric && (p.fabric ?? "").toLowerCase() !== selectedFabric.toLowerCase()) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePrice ?? a.basePrice;
      const priceB = b.salePrice ?? b.basePrice;
      if (sort === "price_asc") return priceA - priceB;
      if (sort === "price_desc") return priceB - priceA;
      if (sort === "newest") {
        return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
      }
      return (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0);
    });
  }, [products, selectedColor, selectedFabric, sort]);

  const hasFilters = Boolean(selectedColor || selectedFabric);

  return (
    <section
      id="category-catalogue"
      aria-label={`${categoryLabel} Catalogue`}
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
            {categoryLabel} Collection
          </p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Explore All {categoryLabel}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {loading
              ? "Loading category catalogue..."
              : `${filteredProducts.length} ${filteredProducts.length === 1 ? "product" : "products"} available`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/shop?category=${encodeURIComponent(categorySlug)}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-mayra-orange transition hover:opacity-80"
          >
            Open in Shop
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-mayra-orange/50 hover:text-mayra-orange"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back to Categories
          </button>
        </div>
      </div>

      {/* Attribute Filters & Sorting (only shown for attributes present in catalogue) */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedColor("");
              setSelectedFabric("");
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              !hasFilters
                ? "border-mayra-orange bg-mayra-orange text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-mayra-orange/50"
            }`}
          >
            All Products
          </button>

          {availableColors.length > 0 && (
            <select
              aria-label="Filter by colour"
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-mayra-orange sm:w-auto sm:py-1.5"
            >
              <option value="">All Colours</option>
              {availableColors.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </select>
          )}

          {availableFabrics.length > 0 && (
            <select
              aria-label="Filter by fabric"
              value={selectedFabric}
              onChange={(e) => setSelectedFabric(e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-mayra-orange sm:w-auto sm:py-1.5"
            >
              <option value="">All Fabrics</option>
              {availableFabrics.map((fabric) => (
                <option key={fabric} value={fabric}>
                  {fabric}
                </option>
              ))}
            </select>
          )}
        </div>

        <select
          aria-label="Sort category products"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-mayra-orange sm:w-auto sm:py-1.5"
        >
          <option value="popularity">Popular</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="newest">New Arrivals</option>
        </select>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-slate-200/70 bg-slate-50/50 p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            No published products found in {categoryLabel}
            {hasFilters ? " matching the selected filters." : " yet."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedColor("");
                setSelectedFabric("");
              }}
              className="mt-4 rounded-lg bg-mayra-orange px-4 py-2 text-xs font-medium text-white hover:bg-mayra-orange-deep"
            >
              Clear Filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
