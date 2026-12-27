"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { CardDeal, type DealCard } from "@/components/ui/card-deal";

interface NewArrivalsShowcaseProps {
  products: Product[];
}

function formatPrice(value: number): string {
  return `INR ${Math.round(value).toLocaleString("en-IN")}`;
}

export function NewArrivalsShowcase({ products }: NewArrivalsShowcaseProps) {
  const cards = useMemo<DealCard[]>(() => {
    return products.slice(0, 4).map((product, index) => {
      const price = product.salePrice ?? product.basePrice;
      const hasDiscount = Boolean(product.salePrice && product.salePrice < product.basePrice);
      const categoryText = product.categorySlug?.replace(/-/g, " ") || "Ethnic";
      const imageUrl = product.images?.[0]?.url || "/products/mens-sherwani-ivory.webp";
      const rank = String(index + 1).padStart(2, "0");

      return {
        label: `${product.name}: ${categoryText}, ${formatPrice(price)}`,
        content: (
          <Link
            href={`/shop/${product.slug}`}
            className="group block h-full w-full overflow-hidden rounded-[inherit] border border-slate-200/80 bg-[var(--deal-bg,#ffffff)] text-[var(--deal-ink,#0f172a)] shadow-[0_12px_32px_rgba(15,23,42,0.06)] transition-colors hover:border-[#FF5500]/40 [container-type:size]"
          >
            <div className="flex h-full items-stretch justify-between gap-[4cqw] p-[4.5cqw]">
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[2.8cqw] font-semibold uppercase tracking-[0.2em] text-[var(--deal-mute,#FF5500)]">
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
        ),
      };
    });
  }, [products]);

  if (cards.length === 0) return null;

  return (
    <div id="new-arrivals" aria-labelledby="new-arrivals-heading">
      <CardDeal
        cards={cards}
        columns={2}
        aspect={0.6}
        radius={16}
        length={2.2}
        tint="#FF5500"
        tintInk="#ffffff"
        curl={40}
        className="border-t border-slate-200/70 bg-white"
      >
        {/* Background image & subtle brand glow */}
        <img
          src="/backgrounds/new-arrivals-bg.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/90 via-white/35 to-white"
        />

        {/* Intro editorial headline: rises in, then lifts and fades smoothly (GPU-only, no scroll blur) */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5 pb-[6svh] text-center">
          <div
            style={{
              opacity: "clamp(0, 1 - (var(--p) - 0.01) * 11, 1)",
              transform: "translate3d(0, calc(clamp(0, var(--p) - 0.01, 0.1) * -40svh), 0)",
              willChange: "opacity, transform",
            }}
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#FF5500]">
              Most Popular
            </p>
            <h2
              id="new-arrivals-heading"
              className="mt-2 font-serif text-[clamp(2.5rem,6vw,4.5rem)] font-medium leading-[1.04] tracking-tight text-slate-900"
            >
              Trending <span className="text-[#FF5500]">Dresses</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-slate-600">
              Scroll to deal the most sought-after handcrafted styles.
            </p>
          </div>
        </div>

        {/* View All CTA once the cards have landed */}
        <div
          className="absolute inset-x-0 bottom-8 z-20 flex justify-center sm:bottom-10"
          style={{
            opacity: "clamp(0, (var(--form) - 0.7) * 3.3, 1)",
          }}
        >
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
      </CardDeal>
    </div>
  );
}
