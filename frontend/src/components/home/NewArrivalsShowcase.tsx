"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import {
  ZoomSliderComp,
  type ZoomSliderItem,
} from "@/components/ui/zoom-slider";

interface NewArrivalsShowcaseProps {
  products: Product[];
}

function formatPrice(value: number): string {
  return `INR ${Math.round(value).toLocaleString("en-IN")}`;
}

export function NewArrivalsShowcase({ products }: NewArrivalsShowcaseProps) {
  const sliderData = useMemo<ZoomSliderItem[]>(() => {
    return products.map((product, idx) => {
      const price = product.salePrice ?? product.basePrice;
      const categoryText = product.categorySlug?.replace(/-/g, " ") || "Ethnic";
      return {
        number: String(idx + 1).padStart(2, "0"),
        src: product.images?.[0]?.url || "/mens-sherwani-ivory.jpg",
        title: product.name,
        desc: `${categoryText} · ${formatPrice(price)}`,
        href: `/product/${encodeURIComponent(product.slug)}`,
      };
    });
  }, [products]);

  if (sliderData.length === 0) return null;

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
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-10">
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
              Drag or scroll to explore the latest styles.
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

          {/* Right interactive ZoomSlider */}
          <div className="min-w-0 flex-1">
            <ZoomSliderComp
              sliderData={sliderData}
              scaleOnHover
              textOnHover
              size={0.78}
              easeScrollPercentage={100}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
