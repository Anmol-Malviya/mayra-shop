"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Category, Collection, PaginationMeta, Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

interface ShopCatalogProps {
  products: Product[];
  meta: PaginationMeta;
  categories: Category[];
  collections: Collection[];
}

export function ShopCatalog({ products, meta, categories, collections }: ShopCatalogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get("q") ?? "");

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    if (key !== "page") params.delete("page");
    router.push(`/shop${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const clearFilters = () => {
    setSearchInput("");
    router.push("/shop");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam("q", searchInput.trim());
  };

  const activeCategory = searchParams.get("category") ?? "";
  const activeCollection = searchParams.get("collection") ?? "";
  const activeSort = searchParams.get("sort") ?? "featured";
  const activeInStock = searchParams.get("inStock") === "true";
  const hasActiveFilters = Boolean(
    searchParams.get("q") || activeCategory || activeCollection || activeInStock,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
            Catalogue
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
            Shop MAYRA ETHNIC
          </h1>
        </div>

        <form onSubmit={handleSearch} className="flex w-full min-w-0 gap-2 md:w-80">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search kurtas, SKU..."
              aria-label="Search products"
              className="w-full min-w-0 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-mayra-orange"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-mayra-orange px-3.5 py-2 text-sm font-medium text-white transition hover:bg-mayra-orange-deep sm:px-4"
          >
            Search
          </button>
        </form>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="mr-1 hidden h-4 w-4 text-slate-500 sm:inline-block" strokeWidth={1.75} />

          <select
            aria-label="Filter by category"
            value={activeCategory}
            onChange={(e) => updateParam("category", e.target.value)}
            className="w-full min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-mayra-orange sm:w-auto sm:py-1.5"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by collection"
            value={activeCollection}
            onChange={(e) => updateParam("collection", e.target.value)}
            className="w-full min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-mayra-orange sm:w-auto sm:py-1.5"
          >
            <option value="">All Collections</option>
            {collections.map((col) => (
              <option key={col._id} value={col.slug}>
                {col.name}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 sm:py-1.5">
            <input
              type="checkbox"
              checked={activeInStock}
              onChange={(e) => updateParam("inStock", e.target.checked ? "true" : "")}
              className="accent-mayra-orange"
            />
            In stock only
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-mayra-orange hover:bg-mayra-orange-soft"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              Clear filters
            </button>
          )}
        </div>

        <select
          aria-label="Sort products"
          value={activeSort}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="w-full min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-mayra-orange sm:w-auto sm:py-1.5"
        >
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="popularity">Popularity</option>
        </select>
      </div>

      {products.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {meta.totalPages > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={meta.page <= 1}
                onClick={() => updateParam("page", String(meta.page - 1))}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 text-sm text-slate-500">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages}
                onClick={() => updateParam("page", String(meta.page + 1))}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-12 rounded-2xl border border-slate-200/70 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No products found</h2>
          <p className="mt-2 text-sm text-slate-500">
            {hasActiveFilters
              ? "Try adjusting or clearing your filters to see available garments."
              : "Publish products via MongoDB / the admin panel to populate the live catalogue."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-lg bg-mayra-orange px-5 py-2 text-sm font-medium text-white hover:bg-mayra-orange-deep"
            >
              Clear All Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
