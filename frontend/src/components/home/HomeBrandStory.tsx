import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ContentPage } from "@/lib/types";

interface HomeBrandStoryProps {
  page: ContentPage | null;
}

const PILLARS = [
  { label: "01", title: "Tailored Silhouettes", note: "Modern cuts engineered for effortless drape." },
  { label: "02", title: "Heritage Craft", note: "Traditional embroidery & artisanal detailing." },
  { label: "03", title: "Refined Fabrics", note: "Breathable silks, linens & structured blends." },
];

/**
 * Editorial brand-story section backed by CMS `GET /api/v1/pages/brand-story`.
 */
export function HomeBrandStory({ page }: HomeBrandStoryProps) {
  const heading = page?.title?.trim() || "About MAYRA ETHNIC";
  const body =
    page?.content?.trim() ||
    "MAYRA ETHNIC brings together contemporary silhouettes and traditional Indian craftsmanship for festive occasions, weddings, and everyday elegance.";

  return (
    <section
      aria-labelledby="home-brand-story-heading"
      className="relative overflow-hidden border-t border-[#FF5500]/15 bg-white py-16 sm:py-20"
    >
      {/* Subtle architectural top accent line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF5500]/60 to-transparent"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5500]" aria-hidden="true" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5500]">
                Editorial · Brand Story
              </p>
            </div>
            <h2
              id="home-brand-story-heading"
              className="mt-2.5 font-serif text-3xl font-medium leading-[1.08] tracking-tight text-slate-900 sm:text-5xl"
            >
              {heading}
            </h2>
            <div className="mt-5 flex items-center gap-2" aria-hidden="true">
              <span className="h-[2px] w-12 bg-[#FF5500]" />
              <span className="h-[2px] w-2 bg-[#FF5500]/30" />
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="max-w-2xl whitespace-pre-line text-base leading-relaxed text-slate-600 sm:text-lg">
              {body}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/about"
                className="group inline-flex items-center gap-2 rounded-lg bg-[#FF5500] px-5 py-2.5 text-xs font-medium tracking-wide text-white shadow-[0_8px_24px_rgba(255,85,0,0.22)] transition-all hover:bg-[#E94B00] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                Our Story
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                />
              </Link>
              <Link
                href="/journal"
                className="inline-flex items-center gap-2 rounded-lg border border-[#FF5500]/30 bg-white px-5 py-2.5 text-xs font-medium tracking-wide text-[#FF5500] transition-colors hover:border-[#FF5500] hover:bg-[#FF5500]/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                Read Journal
              </Link>
            </div>
          </div>
        </div>

        {/* Hairline pillar cards with orange-and-white microdetails */}
        <div className="mt-12 grid gap-4 border-t border-[#FF5500]/15 pt-8 sm:grid-cols-3">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.label}
              className="group relative rounded-xl border border-[#FF5500]/15 bg-white p-5 transition-all duration-200 hover:border-[#FF5500]/40 hover:shadow-[0_10px_28px_rgba(255,85,0,0.06)]"
            >
              <span
                aria-hidden="true"
                className="absolute left-0 top-5 h-6 w-[2px] bg-[#FF5500]/40 transition-all duration-200 group-hover:h-8 group-hover:bg-[#FF5500]"
              />
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center justify-center rounded-md border border-[#FF5500]/20 bg-[#FF5500]/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FF5500]">
                  {pillar.label}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5500]/25 transition-colors group-hover:bg-[#FF5500]" aria-hidden="true" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold tracking-tight text-slate-900">
                {pillar.title}
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                {pillar.note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
