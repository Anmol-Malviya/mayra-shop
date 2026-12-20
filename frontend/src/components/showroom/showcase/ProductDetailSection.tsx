"use client";

import React from "react";
import type { FashionModel } from "./types";

interface ProductDetailSectionProps {
  model: FashionModel | null;
  imageVisible: boolean;
  onBack: () => void;
}

function formatPrice(price?: number, currency = "INR"): string | null {
  if (typeof price !== "number" || !Number.isFinite(price)) return null;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${price.toLocaleString("en-IN")}`;
  }
}

export function ProductDetailSection({
  model,
  imageVisible,
  onBack,
}: ProductDetailSectionProps) {
  if (!model) return null;

  const formattedPrice = formatPrice(model.price, model.currency);

  return (
    <section
      id="product-detail-section"
      aria-label="Product Details"
      className="relative z-20 mx-auto w-full max-w-[1200px] px-6 pt-14 pb-20 sm:px-8"
    >
      <div className="mb-8 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium tracking-[0.18em] text-slate-600 uppercase transition hover:text-[#ef5800] focus:outline-none focus:ring-2 focus:ring-[#ef5800]/40"
        >
          <span aria-hidden="true">←</span> Back to Showroom
        </button>
      </div>

      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)] lg:gap-14">
        {/* Left Column: Selected Dress Image */}
        <div className="flex min-w-0 items-center justify-center">
          <div className="relative flex h-[440px] w-full max-w-[500px] items-center justify-center rounded-2xl bg-slate-50/70 p-6 sm:h-[540px] lg:h-[600px]">
            <img
              id="product-detail-image"
              src={model.imageUrl}
              alt={`${model.name} — ${model.collectionName}`}
              style={{ opacity: imageVisible ? 1 : 0 }}
              className="h-full w-full object-contain object-center drop-shadow-[0_18px_36px_rgba(0,0,0,0.16)] transition-opacity duration-200"
            />
          </div>
        </div>

        {/* Right Column: Editorial Product Information */}
        <div id="product-detail-info" className="min-w-0 space-y-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ef5800] uppercase">
              {model.collectionName}
            </p>
            <h2
              className="mt-2 text-3xl font-medium tracking-wide text-slate-900 sm:text-4xl"
              style={{ fontFamily: "var(--font-cinzel), serif" }}
            >
              {model.name}
            </h2>
            {formattedPrice && (
              <p className="mt-3 text-xl font-medium tracking-wide text-slate-800">
                {formattedPrice}
              </p>
            )}
          </div>

          {model.description && (
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              {model.description}
            </p>
          )}

          <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
            {model.material && (
              <div className="py-3.5">
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Material
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-800">
                  {model.material}
                </dd>
              </div>
            )}

            {model.fabricComposition && model.fabricComposition.length > 0 && (
              <div className="py-3.5">
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Fabric Composition
                </dt>
                <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-800">
                  {model.fabricComposition.map((item, idx) => (
                    <span key={idx}>
                      {item.material}
                      {typeof item.percentage === "number"
                        ? ` (${item.percentage}%)`
                        : ""}
                    </span>
                  ))}
                </dd>
              </div>
            )}

            {model.lining && (
              <div className="py-3.5">
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Lining
                </dt>
                <dd className="mt-1 text-sm text-slate-800">{model.lining}</dd>
              </div>
            )}

            {model.embroidery && (
              <div className="py-3.5">
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Craftsmanship &amp; Embroidery
                </dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {model.embroidery}
                </dd>
              </div>
            )}

            {model.designDetails && model.designDetails.length > 0 && (
              <div className="py-3.5">
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Design Details
                </dt>
                <dd className="mt-1.5 space-y-1 text-sm text-slate-700">
                  {model.designDetails.map((detail, idx) => (
                    <p key={idx}>• {detail}</p>
                  ))}
                </dd>
              </div>
            )}

            {model.careInstructions && model.careInstructions.length > 0 && (
              <div className="py-3.5">
                <dt className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Care Instructions
                </dt>
                <dd className="mt-1.5 space-y-1 text-sm text-slate-700">
                  {model.careInstructions.map((care, idx) => (
                    <p key={idx}>• {care}</p>
                  ))}
                </dd>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
