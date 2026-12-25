"use client";

import Link from "next/link";
import type { Category, Product } from "@/lib/types";
import {
  ShowroomRunway,
  type CategorySelectionPayload,
} from "@/components/showroom/ShowroomRunway";
import { SHOWROOM_MODELS } from "@/data/showroomModels";

export interface CategoryOverviewStats {
  totalProducts: number;
  colors: string[];
  fabrics: string[];
}

interface HeroExperienceProps {
  categories?: Category[];
  featuredProducts?: Product[];
  selectedCategory?: CategorySelectionPayload | null;
  categoryOverview?: CategoryOverviewStats | null;
  onCategorySelect?: (category: CategorySelectionPayload | null) => void;
}

export function HeroExperience({
  featuredProducts = [],
  selectedCategory = null,
  categoryOverview = null,
  onCategorySelect,
}: HeroExperienceProps) {
  const mobileCards = featuredProducts.slice(0, 2);
  return (
    <div className="relative w-full bg-white px-3 pb-5 pt-2 sm:px-6 sm:pb-7 sm:pt-3 lg:px-20 lg:pb-8 lg:pt-4">
      {/* Left Vertical Social Rail */}
      <aside
        aria-label="Social links"
        className="pointer-events-auto absolute left-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 xl:left-7 lg:flex"
      >
        <span aria-hidden="true" className="h-12 w-px bg-mayra-orange/65" />
        <a
          href="https://www.instagram.com/mayraethnicindore?knvt=ZHp1dTE1ZDE4OXI="
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-800 shadow-[0_4px_14px_rgba(0,0,0,0.04)] transition hover:border-mayra-orange/50 hover:text-mayra-orange"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
        </a>
        <a
          href="https://wa.me/917987837169"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-800 shadow-[0_4px_14px_rgba(0,0,0,0.04)] transition hover:border-mayra-orange/50 hover:text-mayra-orange"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        </a>
        <a
          href="mailto:mayrashopweb@gmail.com"
          aria-label="Email"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-800 shadow-[0_4px_14px_rgba(0,0,0,0.04)] transition hover:border-mayra-orange/50 hover:text-mayra-orange"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
        </a>
        <span aria-hidden="true" className="h-12 w-px bg-mayra-orange/65" />
      </aside>

      <ShowroomRunway
        models={SHOWROOM_MODELS}
        selectedCategory={selectedCategory}
        categoryOverview={categoryOverview}
        onCategorySelect={onCategorySelect}
        className="relative overflow-hidden rounded-[24px] border border-slate-200/70 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.05)] sm:rounded-[28px] lg:rounded-[32px]"
      >
        {/* Showroom hero background image */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <img
            src="/backgrounds/hero-showroom-bg.webp"
            alt=""
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          {/* Subtle bottom white fade so floor stays crisp */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white/55 via-white/15 to-transparent sm:h-20" />
        </div>

        <h1 className="sr-only">MAYRA ETHNIC — Men&apos;s Ethnic Showroom</h1>

        <style>{`
          @keyframes cardPopIn { from { opacity: 0; transform: translateY(28px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
          @keyframes textRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        `}</style>
      </ShowroomRunway>

      {/* Mobile 2-column quick-browse product cards right below the hero stage */}
      {mobileCards.length > 0 && !selectedCategory && (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:hidden">
          {mobileCards.map((product) => (
            <Link
              key={product.slug}
              href={`/shop/${product.slug}`}
              className="group overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_6px_20px_rgba(0,0,0,0.04)] transition active:scale-[0.98]"
            >
              <div className="aspect-[4/4.3] w-full overflow-hidden bg-slate-100">
                <img
                  src={product.images?.[0]?.url || "/brand/mayra-logo.png"}
                  alt={product.images?.[0]?.alt || product.name}
                  className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                  loading="eager"
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-2.5 py-2.5">
                <p className="line-clamp-2 text-[10px] font-semibold uppercase leading-tight tracking-[0.04em] text-slate-900">
                  {product.name}
                </p>
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-mayra-orange text-white"
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Mobile horizontal social rail at the bottom of the hero */}
      <div
        aria-label="Social links"
        className="mt-4 flex items-center justify-center gap-3 sm:hidden"
      >
        <span aria-hidden="true" className="h-px w-10 bg-mayra-orange/65" />
        <a
          href="https://www.instagram.com/mayraethnicindore?knvt=ZHp1dTE1ZDE4OXI="
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-800 shadow-[0_4px_14px_rgba(0,0,0,0.04)] transition hover:border-mayra-orange/50 hover:text-mayra-orange"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
        </a>
        <a
          href="https://wa.me/917987837169"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-800 shadow-[0_4px_14px_rgba(0,0,0,0.04)] transition hover:border-mayra-orange/50 hover:text-mayra-orange"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        </a>
        <a
          href="mailto:mayrashopweb@gmail.com"
          aria-label="Email"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-800 shadow-[0_4px_14px_rgba(0,0,0,0.04)] transition hover:border-mayra-orange/50 hover:text-mayra-orange"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
        </a>
        <span aria-hidden="true" className="h-px w-10 bg-mayra-orange/65" />
      </div>
    </div>
  );
}
