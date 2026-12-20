"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCw } from "lucide-react";
import type { Product } from "@/lib/types";
import { BrandIntroAnimation } from "./BrandIntroAnimation";
import { Navbar } from "./Navbar";

interface FashionShowcaseProps {
  products: Product[];
}

export function FashionShowcase({ products }: FashionShowcaseProps) {
  const [introDone, setIntroDone] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const hasProducts = products.length > 0;
  const activeProduct = hasProducts ? products[activeIndex % products.length] : null;

  const rotateNext = () => {
    if (!hasProducts) return;
    setActiveIndex((prev) => (prev + 1) % products.length);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <BrandIntroAnimation onComplete={() => setIntroDone(true)} />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <section
          aria-label="Interactive Showroom"
          className={`rounded-2xl border border-slate-200/70 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-opacity duration-500 sm:p-10 ${
            introDone ? "opacity-100" : "opacity-90"
          }`}
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
                Interactive Showroom
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                {activeProduct ? activeProduct.name : "MAYRA ETHNIC Men's Showroom"}
              </h1>
              <p className="mt-4 text-sm leading-6 text-slate-600 sm:text-base">
                {activeProduct
                  ? activeProduct.shortDescription ?? activeProduct.description
                  : "Connect MongoDB and publish products via the admin dashboard to populate the live interactive showroom. No hardcoded sample products are displayed in production."}
              </p>

              {activeProduct && (
                <div className="mt-6 flex items-baseline gap-3">
                  <span className="text-2xl font-semibold text-slate-900">
                    {activeProduct.currency} {(activeProduct.salePrice ?? activeProduct.basePrice).toLocaleString("en-IN")}
                  </span>
                  {activeProduct.salePrice && activeProduct.salePrice < activeProduct.basePrice && (
                    <span className="text-sm text-slate-400 line-through">
                      {activeProduct.currency} {activeProduct.basePrice.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {activeProduct ? (
                  <Link
                    href={`/shop/${activeProduct.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep"
                  >
                    View Garment
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                ) : (
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep"
                  >
                    Explore Shop
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                )}

                {hasProducts && (
                  <button
                    type="button"
                    onClick={rotateNext}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-mayra-orange/50 hover:text-mayra-orange"
                  >
                    <RotateCw className="h-4 w-4" strokeWidth={1.75} />
                    Rotate Formation
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative flex min-h-[340px] items-center justify-center rounded-xl border border-slate-200/70 bg-mayra-orange-soft/40 p-6">
                {activeProduct ? (
                  <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
                    {products.slice(0, 3).map((item, idx) => {
                      const isActive = idx === activeIndex % Math.min(3, products.length);
                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`rounded-xl border p-4 text-left transition ${
                            isActive
                              ? "border-mayra-orange bg-white shadow-[0_8px_30px_rgb(232,93,4,0.12)]"
                              : "border-slate-200/70 bg-white/80 hover:border-mayra-orange/40"
                          }`}
                        >
                          <p className="text-xs font-medium uppercase tracking-wider text-mayra-orange">
                            {item.categorySlug}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">{item.name}</p>
                          <p className="mt-2 text-xs text-slate-500">
                            {item.currency} {(item.salePrice ?? item.basePrice).toLocaleString("en-IN")}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="max-w-md text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-mayra-orange/20 bg-white text-mayra-orange">
                      <RotateCw className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-slate-900">
                      Showroom Ready for Live Catalog
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Add published products through the backend API or admin console to activate the circular model formation.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
