import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/shop/ProductCard";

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
              className="mt-2 text-2xl font-semibold tracking-tight text-mayra-ink sm:text-3xl lg:text-4xl"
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
          <div className="mt-10 rounded-2xl border border-slate-200/70 bg-white px-6 py-12 text-center">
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
          <div className="mt-10 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
