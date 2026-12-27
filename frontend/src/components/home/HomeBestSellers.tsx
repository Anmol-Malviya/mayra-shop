import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BestSellerCard } from "./BestSellerCard";
import type { Product } from "@/lib/types";

interface HomeBestSellersProps {
  products: Product[];
}

export function HomeBestSellers({ products }: HomeBestSellersProps) {
  return (
    <section
      id="best-sellers"
      aria-labelledby="best-sellers-heading"
      className="border-t border-[#FF5500]/12 bg-white py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Clean rectangular editorial header */}
        <div className="flex flex-col justify-between gap-5 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5500]" aria-hidden="true" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5500]">
                Customer Favorites
              </p>
            </div>
            <div className="mt-1.5 flex items-baseline gap-3">
              <h2
                id="best-sellers-heading"
                className="font-serif text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl"
              >
                Best Sellers
              </h2>
              {products.length > 0 && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                  {String(products.length).padStart(2, "0")}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Our most-loved silhouettes, ranked by customer demand and festive season favorites.
            </p>
          </div>

          <Link
            href="/shop?sort=popularity"
            className="group inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-slate-900 bg-white px-4 py-2.5 text-xs font-medium tracking-wide text-slate-900 transition-colors hover:border-[#FF5500] hover:bg-[#FF5500] hover:text-white sm:self-auto"
          >
            <span>Explore Catalogue</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </Link>
        </div>

        {/* Dedicated Best Seller cards grid */}
        {products.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center text-sm text-slate-500">
            No best sellers are currently designated in the catalogue.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, idx) => (
              <BestSellerCard key={product._id} product={product} rank={idx + 1} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
