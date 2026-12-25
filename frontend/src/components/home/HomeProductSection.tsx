import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";

interface HomeProductSectionProps {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  products: Product[];
  ctaLabel: string;
  ctaHref: string;
  emptyMessage: string;
  tone?: "white" | "cream";
}

function formatPrice(value: number): string {
  return `INR ${Math.round(value).toLocaleString("en-IN")}`;
}

function AsymmetricProductCard({
  product,
  layout,
}: {
  product: Product;
  layout: "wide-left" | "wide-right" | "vertical-short" | "vertical-tall";
}) {
  const price = product.salePrice ?? product.basePrice;
  const comparePrice =
    product.salePrice && product.salePrice < product.basePrice
      ? product.basePrice
      : undefined;
  const discountPct =
    comparePrice && comparePrice > price
      ? Math.round(((comparePrice - price) / comparePrice) * 100)
      : null;
  const imageSrc = product.images?.[0]?.url || "/products/mens-sherwani-ivory.webp";
  const categoryText = product.categorySlug?.replace(/-/g, " ") || "Ethnic";
  const badge = product.isBestseller ? "Bestseller" : "New";

  if (layout === "wide-left" || layout === "wide-right") {
    const isImageRight = layout === "wide-right";
    return (
      <Link
        href={`/shop/${encodeURIComponent(product.slug)}`}
        className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200/75 bg-white shadow-[0_6px_24px_rgb(0,0,0,0.03)] transition-all duration-300 hover:border-slate-300 hover:shadow-[0_12px_32px_rgb(0,0,0,0.06)] sm:col-span-2 sm:flex-row ${
          isImageRight ? "lg:col-span-3" : "lg:col-span-2"
        }`}
      >
        {/* Full uncropped image */}
        <div
          className={`relative m-[2px] aspect-[4/3] shrink-0 overflow-hidden rounded-[10px] bg-white p-3 sm:w-[46%] ${
            isImageRight ? "sm:order-2 sm:w-[42%]" : ""
          }`}
        >
          <img
            src="/backgrounds/product-card-bg.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <span className="absolute left-3.5 top-3.5 z-10 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-white">
            {badge}
          </span>
          <img
            src={imageSrc}
            alt={product.name}
            loading="lazy"
            className="relative z-[1] h-full max-h-[340px] w-full object-contain object-bottom transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>

        {/* Side content panel */}
        <div
          className={`flex flex-1 flex-col justify-between p-5 sm:p-7 ${
            isImageRight ? "sm:order-1" : ""
          }`}
        >
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FF5500]">
              {categoryText}
            </p>
            <h3 className="mt-2 font-serif text-xl font-medium leading-snug text-slate-900 transition-colors group-hover:text-[#FF5500] sm:text-2xl">
              {product.name}
            </h3>
            {product.description && (
              <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-slate-500 sm:text-sm">
                {product.description}
              </p>
            )}
          </div>

          <div className="mt-6 flex items-end justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-base font-semibold text-slate-900">
                {formatPrice(price)}
              </span>
              {comparePrice && (
                <span className="text-xs text-slate-400 line-through">
                  {formatPrice(comparePrice)}
                </span>
              )}
              {discountPct !== null && (
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                  -{discountPct}%
                </span>
              )}
            </div>

            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors group-hover:border-[#FF5500] group-hover:bg-[#FF5500] group-hover:text-white">
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  const isShort = layout === "vertical-short";
  return (
    <Link
      href={`/shop/${encodeURIComponent(product.slug)}`}
      className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200/75 bg-white shadow-[0_6px_24px_rgb(0,0,0,0.03)] transition-all duration-300 hover:border-slate-300 hover:shadow-[0_12px_32px_rgb(0,0,0,0.06)] lg:col-span-1 ${
        isShort ? "lg:self-end" : "lg:self-start"
      }`}
    >
      {/* Full uncropped portrait image */}
      <div className="relative m-[2px] aspect-[4/3] overflow-hidden rounded-[10px] bg-white p-3">
        <img
          src="/backgrounds/product-card-bg.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <span className="absolute left-3 top-3 z-10 rounded-md border border-slate-200/80 bg-white/95 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-900">
          {badge}
        </span>
        <img
          src={imageSrc}
          alt={product.name}
          loading="lazy"
          className="relative z-[1] h-full w-full object-contain object-bottom transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>

      {/* Bottom content panel */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FF5500]">
            {categoryText}
          </p>
          <h3 className="mt-1 line-clamp-1 text-sm font-medium text-slate-900 transition-colors group-hover:text-[#FF5500]">
            {product.name}
          </h3>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-xs font-semibold text-slate-900">
              {formatPrice(price)}
            </span>
            {comparePrice && (
              <span className="text-[11px] text-slate-400 line-through">
                {formatPrice(comparePrice)}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium text-emerald-700">
            In Stock
          </span>
        </div>
      </div>
    </Link>
  );
}

export function HomeProductSection({
  id,
  eyebrow,
  title,
  description,
  products,
  ctaLabel,
  ctaHref,
  emptyMessage,
  tone = "white",
}: HomeProductSectionProps) {
  const bgClass = tone === "cream" ? "bg-[#FFF8F2]" : "bg-white";
  const borderClass = tone === "cream" ? "border-mayra-orange/15" : "border-slate-200/70";

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`border-t border-slate-200/70 py-16 sm:py-20 lg:py-24 ${bgClass}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end ${borderClass}`}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mayra-orange">
              {eyebrow}
            </p>
            <h2
              id={`${id}-heading`}
              className="mt-2 font-serif text-3xl font-medium tracking-tight text-mayra-ink sm:text-4xl"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            )}
          </div>
          <Link
            href={ctaHref}
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-700 transition hover:text-mayra-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mayra-orange"
          >
            {ctaLabel}
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200/70 bg-white px-6 py-12 text-center">
            <p className="text-sm text-slate-600">{emptyMessage}</p>
            <Link
              href="/shop"
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition hover:border-mayra-orange/40 hover:text-mayra-orange"
            >
              Browse Shop
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-5">
            {products.map((product, idx) => {
              const slot = idx % 5;
              const layout: "wide-left" | "wide-right" | "vertical-short" | "vertical-tall" =
                slot === 0
                  ? "wide-left"
                  : slot === 4
                    ? "wide-right"
                    : slot === 1 || slot === 3
                      ? "vertical-short"
                      : "vertical-tall";
              return (
                <AsymmetricProductCard
                  key={product._id}
                  product={product}
                  layout={layout}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
