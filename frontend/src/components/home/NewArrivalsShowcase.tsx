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
    return products.slice(0, 4).map((product) => {
      const price = product.salePrice ?? product.basePrice;
      const categoryText = product.categorySlug?.replace(/-/g, " ") || "Ethnic";
      const imageUrl = product.images?.[0]?.url || "/mens-sherwani-ivory.jpg";

      return {
        label: `${product.name}: ${categoryText}, ${formatPrice(price)}`,
        content: (
          <div className="h-full w-full bg-[var(--deal-bg,#ffffff)] text-[var(--deal-ink,#0f172a)] [container-type:size]">
            <div className="flex h-full items-stretch justify-between gap-[4cqw] p-[5cqw]">
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <span className="block text-[3cqw] font-medium uppercase tracking-[0.2em] text-[var(--deal-mute,#FF5500)]">
                    {categoryText}
                  </span>
                  <h3 className="mt-[2cqw] line-clamp-2 font-serif text-[6.5cqw] font-medium leading-[1.08] tracking-[-0.02em]">
                    {product.name}
                  </h3>
                </div>
                <p className="text-[3.8cqw] font-medium tracking-wide text-[var(--deal-mute,#64748b)]">
                  {formatPrice(price)}
                </p>
              </div>
              <div className="relative aspect-[3/4] h-full shrink-0 overflow-hidden rounded-[2.5cqw] bg-slate-50">
                <img
                  src={imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          </div>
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
        length={3.2}
        tint="#FF5500"
        tintInk="#ffffff"
        curl={100}
        className="border-t border-slate-200/70 bg-white"
      >
        {/* Background image & subtle brand glow */}
        <img
          src="/new-arrivals-bg.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/90 via-white/35 to-white"
        />

        {/* Intro editorial headline: rises in, then lifts/blurs/fades as cards deal */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5 pb-[6svh] text-center">
          <div
            style={{
              opacity: "clamp(0, 1 - (var(--p) - 0.01) * 11, 1)",
              translate: "0 calc(clamp(0, var(--p) - 0.01, 0.1) * -60svh)",
              filter: "blur(calc(clamp(0, var(--p) - 0.01, 0.1) * 60px))",
            }}
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#FF5500]">
              Latest Releases
            </p>
            <h2
              id="new-arrivals-heading"
              className="mt-2 font-serif text-[clamp(2.5rem,6vw,4.5rem)] font-medium leading-[1.04] tracking-tight text-slate-900"
            >
              New <span className="text-[#FF5500]">Arrivals</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-slate-600">
              Scroll to deal the latest handcrafted styles.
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
            href="/shop?sort=newest"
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
