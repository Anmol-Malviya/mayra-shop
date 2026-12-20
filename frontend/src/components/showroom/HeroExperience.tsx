"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PhotoWheel, type WheelPhoto } from "@/components/ui/photo-wheel";

const HERO_PHOTOS: WheelPhoto[] = [
  { src: "/mens-kurta-saffron.jpg", alt: "Saffron Chanderi silk kurta set" },
  { src: "/mens-sherwani-ivory.jpg", alt: "Ivory raw silk wedding sherwani" },
  { src: "/mens-nehru-charcoal.jpg", alt: "Charcoal linen-silk Nehru jacket" },
  { src: "/mens-indowestern-navy.jpg", alt: "Deep navy Indo-Western bandhgala" },
  { src: "/mens-kurta-emerald.jpg", alt: "Emerald green silk kurta set" },
  { src: "/mens-sherwani-maroon.jpg", alt: "Royal maroon velvet wedding sherwani" },
  { src: "/mens-bandi-mustard.jpg", alt: "Mustard printed festive Nehru bandi jacket" },
];

export function HeroExperience() {
  const [showTraditional, setShowTraditional] = useState(false);

  return (
    <PhotoWheel
      items={HERO_PHOTOS}
      speed={1}
      drift={0}
      onWheelComplete={setShowTraditional}
      className="bg-cover bg-center bg-no-repeat"
    >
      {/* Full-bleed royal ivory arch background (fades to pure white for Traditional Wear cards) */}
      <img
        src="/hero-bg-royal.jpg"
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-700 ${
          showTraditional ? "opacity-0" : "opacity-100"
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-0 z-10 bg-white transition-opacity duration-700 ${
          showTraditional ? "opacity-100" : "opacity-0"
        }`}
      />
      <div className="pointer-events-none relative z-20 flex flex-col justify-between gap-4 px-[5vw] pt-[8svh] sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mayra-orange">
            {showTraditional ? "Heritage & Craft" : "Men's Ethnic Showroom"}
          </p>
          <h1
            key={showTraditional ? "traditional" : "collections"}
            className="mt-2.5 max-w-2xl text-[clamp(2.25rem,5vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-slate-900"
            style={{ animation: "textRise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both" }}
          >
            {showTraditional ? "Traditional Wear" : "Mayra Collections"}
          </h1>
          {!showTraditional && (
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-95"
              >
                Shop Collection
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <button
                type="button"
                onClick={() => setShowTraditional(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-mayra-orange/40 hover:text-mayra-orange"
              >
                Traditional Edit
              </button>
            </div>
          )}
        </div>

        {/* Animated editorial copy on top-right when Traditional Wear is active */}
        {showTraditional && (
          <div
            className="max-w-sm pb-1 text-left sm:text-right"
            style={{ animation: "textRise 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.15s both" }}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Small-Batch Tailoring
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Handcrafted Chanderi silk, zari embroidery, and structured silhouettes made for celebrations.
            </p>
          </div>
        )}
      </div>

      {/* Same-screen staggered editorial grid for Traditional Wear */}
      {showTraditional && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-[2.5svh] z-30 mx-auto max-w-7xl px-4 sm:px-[5vw] lg:bottom-[5svh]">
          <div className="grid grid-cols-2 items-end gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
            {[
              { title: "Sherwanis", slug: "sherwanis", price: "From INR 12,999", image: "/mens-sherwani-ivory.jpg", height: "h-[28svh] sm:h-[32svh] lg:h-[54svh]" },
              { title: "Kurtas", slug: "kurtas", price: "From INR 2,999", image: "/mens-kurta-saffron.jpg", height: "h-[25svh] sm:h-[28svh] lg:h-[46svh]" },
              { title: "Nehru Jackets", slug: "nehru-jackets", price: "From INR 4,499", image: "/mens-nehru-charcoal.jpg", height: "h-[28svh] sm:h-[32svh] lg:h-[54svh]" },
              { title: "Indo-Western", slug: "indo-western", price: "From INR 7,999", image: "/mens-indowestern-navy.jpg", height: "h-[25svh] sm:h-[28svh] lg:h-[46svh]" },
            ].map((card, i) => (
              <Link
                key={card.slug}
                href={`/shop?category=${encodeURIComponent(card.slug)}`}
                className={`group relative overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-100 shadow-[0_12px_36px_rgb(0,0,0,0.06)] transition hover:border-mayra-orange/40 ${card.height}`}
                style={{ animation: `cardPopIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) ${0.06 + i * 0.08}s both` }}
              >
                <img
                  src={card.image}
                  alt={card.title}
                  className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent p-3 sm:p-4 lg:p-5 text-white">
                  <div>
                    <h2 className="text-sm font-semibold sm:text-base">{card.title}</h2>
                    <p className="text-[11px] text-white/80 sm:text-xs">{card.price}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes cardPopIn { from { opacity: 0; transform: translateY(28px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes textRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </PhotoWheel>
  );
}
