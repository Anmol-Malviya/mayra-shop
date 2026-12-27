"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";

interface NewArrivalsShowcaseProps {
  products: Product[];
}

function formatPrice(value: number): string {
  return `INR ${Math.round(value).toLocaleString("en-IN")}`;
}

export function NewArrivalsShowcase({ products }: NewArrivalsShowcaseProps) {
  const items = products.slice(0, 4);
  if (items.length === 0) return null;

  return (
    <section
      id="new-arrivals"
      aria-labelledby="new-arrivals-heading"
      className="relative overflow-hidden border-t border-slate-200/70 bg-white py-14 sm:py-16 lg:py-20"
    >
      {/* Background image & subtle brand glow */}
      <img
        src="/backgrounds/new-arrivals-bg.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/90 via-white/40 to-white"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#FF5500]">
            Most Popular
          </p>
          <h2
            id="new-arrivals-heading"
            className="mt-2 font-serif text-3xl font-medium tracking-tight text-slate-900 sm:text-5xl"
          >
            Trending <span className="text-[#FF5500]">Dresses</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600">
            The most sought-after handcrafted styles from our latest edit.
          </p>
        </div>

        {/* Static 2x2 grid with the exact same card design (zero scroll animation/lag) */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {items.map((product, index) => {
            const price = product.salePrice ?? product.basePrice;
            const hasDiscount = Boolean(product.salePrice && product.salePrice < product.basePrice);
            const categoryText = product.categorySlug?.replace(/-/g, " ") || "Ethnic";
            const imageUrl = product.images?.[0]?.url || "/products/mens-sherwani-ivory.webp";
            const rank = String(index + 1).padStart(2, "0");

            return (
              <Link
                key={product._id}
                href={`/shop/${product.slug}`}
                className="group block aspect-[1/0.58] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-slate-900 shadow-[0_12px_32px_rgba(15,23,42,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF5500]/45 hover:shadow-[0_16px_36px_rgba(255,85,0,0.10)] [container-type:size]"
              >
                <div className="flex h-full items-stretch justify-between gap-[4cqw] p-[4.5cqw]">
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[2.8cqw] font-semibold uppercase tracking-[0.2em] text-[#FF5500]">
                          {categoryText}
                        </span>
                        <span className="shrink-0 font-mono text-[2.6cqw] font-medium text-slate-400">
                          {rank}
                        </span>
                      </div>
                      <h3 className="mt-[2.2cqw] line-clamp-2 font-serif text-[6.4cqw] font-medium leading-[1.08] tracking-[-0.02em] text-slate-900 transition-colors group-hover:text-[#FF5500]">
                        {product.name}
                      </h3>
                    </div>

                    <div className="flex items-end justify-between gap-2 border-t border-slate-200/70 pt-[2.8cqw]">
                      <div className="min-w-0">
                        <p className="text-[4.2cqw] font-semibold tracking-tight text-slate-900">
                          {formatPrice(price)}
                        </p>
                        {hasDiscount && (
                          <p className="text-[2.8cqw] text-slate-400 line-through">
                            {formatPrice(product.basePrice)}
                          </p>
                        )}
                      </div>
                      <span className="inline-flex h-[7.5cqw] w-[7.5cqw] shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 transition-all duration-200 group-hover:border-[#FF5500] group-hover:bg-[#FF5500] group-hover:text-white">
                        <ArrowRight className="h-[3.5cqw] w-[3.5cqw]" strokeWidth={1.75} />
                      </span>
                    </div>
                  </div>

                  <div className="relative aspect-[3/4] h-full shrink-0 overflow-hidden rounded-[2.8cqw] border border-slate-200/70 bg-slate-50">
                    <img
                      src={imageUrl}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* View All CTA */}
        <div className="mt-8 flex justify-center">
          <Link
            href="/shop?sort=popularity"
            className="group inline-flex items-center gap-2 rounded-lg bg-[#FF5500] px-5 py-2.5 text-xs font-medium tracking-wide text-white shadow-[0_8px_24px_rgba(255,85,0,0.22)] transition-colors hover:bg-[#E94B00]"
          >
            <span>View All</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
