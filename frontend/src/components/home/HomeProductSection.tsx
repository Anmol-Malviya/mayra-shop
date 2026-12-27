import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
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
  const bgCls = tone === "cream" ? "bg-[#FFFAF6]" : "bg-white";

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`border-t border-[#FF5500]/12 py-14 sm:py-16 lg:py-20 ${bgCls}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/70 pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5500]" aria-hidden="true" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5500]">
                {eyebrow}
              </p>
            </div>
            <div className="mt-1.5 flex items-baseline gap-3">
              <h2
                id={`${id}-heading`}
                className="font-serif text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl"
              >
                {title}
              </h2>
              {products.length > 0 && (
                <span className="rounded-md border border-[#FF5500]/20 bg-[#FF5500]/5 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FF5500]">
                  {products.length}
                </span>
              )}
            </div>
            {description && (
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500">
                {description}
              </p>
            )}
          </div>

          <Link
            href={ctaHref}
            className="group inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-[#FF5500]/30 bg-white px-4 py-2 text-xs font-medium tracking-wide text-[#FF5500] transition-colors hover:border-[#FF5500] hover:bg-[#FF5500] hover:text-white sm:self-auto"
          >
            <span>{ctaLabel}</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </Link>
        </div>

        {/* Uniform responsive grid */}
        {products.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
            {emptyMessage}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
