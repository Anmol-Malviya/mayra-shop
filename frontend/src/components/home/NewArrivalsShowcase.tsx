"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";

interface NewArrivalsShowcaseProps {
  products: Product[];
}

interface AsymmetricSlot {
  wrapperClass: string;
  aspectClass: string;
  featured?: boolean;
}

const ASYMMETRIC_SLOTS: AsymmetricSlot[] = [
  {
    wrapperClass: "lg:mt-12",
    aspectClass: "aspect-[4/5]",
  },
  {
    wrapperClass: "lg:mt-2",
    aspectClass: "aspect-[3/4]",
  },
  {
    wrapperClass: "lg:mt-0",
    aspectClass: "aspect-[3/4.3]",
    featured: true,
  },
  {
    wrapperClass: "lg:mt-8",
    aspectClass: "aspect-[4/5]",
  },
];

function formatPrice(value: number): string {
  return `INR ${Math.round(value).toLocaleString("en-IN")}`;
}

export function NewArrivalsShowcase({ products }: NewArrivalsShowcaseProps) {
  const [offset, setOffset] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (products.length <= 1 || isPaused) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setOffset((prev) => (prev + 1) % products.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [products.length, isPaused]);

  const visibleProducts = useMemo(() => {
    if (products.length === 0) return [];
    const count = Math.min(4, products.length);
    return Array.from({ length: count }, (_, i) => {
      return products[(offset + i) % products.length];
    });
  }, [products, offset]);

  if (visibleProducts.length === 0) return null;

  const handlePrev = () => {
    setOffset((prev) => (prev - 1 + products.length) % products.length);
  };

  const handleNext = () => {
    setOffset((prev) => (prev + 1) % products.length);
  };

  const dotCount = Math.min(products.length, 4);

  return (
    <section
      id="new-arrivals"
      aria-labelledby="new-arrivals-heading"
      className="relative overflow-hidden border-t border-slate-200/70 bg-white py-16 sm:py-20 lg:py-24"
    >
      {/* Background image */}
      <img
        src="/new-arrivals-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/55 via-white/15 to-transparent"
      />
      {/* Top white fade & soft blur */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 backdrop-blur-sm sm:h-16"
        style={{
          maskImage: "linear-gradient(to bottom, black 0%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-white/80 via-white/35 to-transparent sm:h-16"
      />
      {/* Bottom white fade & soft blur */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 backdrop-blur-md sm:h-44"
        style={{
          maskImage: "linear-gradient(to top, black 0%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 0%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-white via-white/75 to-transparent sm:h-44"
      />

      <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:gap-12">
          {/* Left editorial text column */}
          <div className="shrink-0 lg:w-[270px] xl:w-[290px]">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#FF5500]">
              Latest Releases
            </p>
            <h2
              id="new-arrivals-heading"
              className="mt-2 font-serif text-4xl font-medium leading-[1.06] tracking-tight text-slate-900 sm:text-5xl"
            >
              New
              <span className="block text-[#FF5500]">Arrivals</span>
            </h2>
            <p className="mt-4 max-w-[240px] text-sm leading-relaxed text-slate-600">
              Latest styles crafted for modern traditions.
            </p>

            <Link
              href="/shop?sort=newest"
              className="group mt-7 inline-flex items-center gap-2 rounded-lg bg-[#FF5500] px-5 py-2.5 text-xs font-medium tracking-wide text-white shadow-[0_8px_24px_rgba(255,85,0,0.22)] transition-colors hover:bg-[#E94B00]"
            >
              <span>View All</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </Link>
          </div>

          {/* Right asymmetric premium cards */}
          <div className="min-w-0 flex-1">
            <div
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-4 lg:items-start lg:gap-5 lg:overflow-visible lg:pb-0"
            >
              {visibleProducts.map((product, idx) => {
                const slot = ASYMMETRIC_SLOTS[idx] ?? ASYMMETRIC_SLOTS[0];
                const isFeatured = Boolean(slot.featured);
                const price = product.salePrice ?? product.basePrice;
                const comparePrice =
                  product.salePrice && product.salePrice < product.basePrice
                    ? product.basePrice
                    : undefined;
                const imageSrc =
                  product.images?.[0]?.url || "/mens-sherwani-ivory.jpg";
                const categoryText =
                  product.categorySlug?.replace(/-/g, " ") || "Ethnic";
                const badgeText = product.isBestseller ? "Bestseller" : "New";

                return (
                  <Link
                    key={`${product._id}-${idx}`}
                    href={`/product/${encodeURIComponent(product.slug)}`}
                    className={`group flex w-[76vw] max-w-[270px] shrink-0 snap-start flex-col rounded-xl border bg-white/90 p-2 backdrop-blur-sm transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF5500] lg:w-auto lg:max-w-none ${slot.wrapperClass} ${
                      isFeatured
                        ? "border-slate-300/90 shadow-[0_12px_36px_rgb(0,0,0,0.08)] hover:border-[#FF5500]/50"
                        : "border-slate-200/70 shadow-[0_6px_24px_rgb(0,0,0,0.04)] hover:border-slate-300"
                    }`}
                  >
                    {/* Image frame */}
                    <div
                      className={`relative w-full overflow-hidden rounded-lg bg-[#FAF8F5] ${slot.aspectClass}`}
                    >
                      <span
                        className={`absolute left-2.5 top-2.5 z-10 rounded-md px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] ${
                          isFeatured || product.isBestseller
                            ? "bg-slate-900 text-white"
                            : "border border-slate-200/70 bg-white/90 text-slate-900 backdrop-blur-sm"
                        }`}
                      >
                        {badgeText}
                      </span>

                      <img
                        src={imageSrc}
                        alt={product.name}
                        loading={isFeatured ? "eager" : "lazy"}
                        className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </div>

                    {/* Minimal text details */}
                    <div className="flex items-start justify-between gap-2 px-1 pb-1 pt-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#FF5500]">
                          {categoryText}
                        </p>
                        <h3 className="mt-0.5 line-clamp-1 text-[13px] font-medium text-slate-900 transition-colors group-hover:text-[#FF5500]">
                          {product.name}
                        </h3>
                        <div className="mt-1 flex items-baseline gap-1.5">
                          <span className="text-xs font-semibold text-slate-900">
                            {formatPrice(price)}
                          </span>
                          {comparePrice && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatPrice(comparePrice)}
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="mt-3.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 text-slate-500 transition-colors group-hover:border-[#FF5500] group-hover:bg-[#FF5500] group-hover:text-white">
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Minimal pagination & arrow controls */}
            <div className="mt-6 flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: dotCount }).map((_, idx) => {
                  const isActiveDot = offset % dotCount === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Show slide ${idx + 1}`}
                      onClick={() => setOffset(idx)}
                      className={`h-1 rounded-full transition-all duration-300 ${
                        isActiveDot
                          ? "w-6 bg-slate-900"
                          : "w-2 bg-slate-300 hover:bg-slate-400"
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous new arrival"
                  onClick={handlePrev}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/90 text-slate-700 backdrop-blur-sm transition-colors hover:border-slate-900 hover:text-slate-900"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label="Next new arrival"
                  onClick={handleNext}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900 bg-slate-900 text-white transition-colors hover:border-[#FF5500] hover:bg-[#FF5500]"
                >
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
