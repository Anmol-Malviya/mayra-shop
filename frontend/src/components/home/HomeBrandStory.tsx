import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ContentPage } from "@/lib/types";

interface HomeBrandStoryProps {
  page: ContentPage | null;
}

/**
 * Editorial brand-story section backed by CMS `GET /api/v1/pages/brand-story`.
 * When no CMS page is published, displays only the approved existing copy from
 * `/about` without fabricating history, partnerships, or awards.
 */
export function HomeBrandStory({ page }: HomeBrandStoryProps) {
  const heading = page?.title?.trim() || "About MAYRA ETHNIC";
  const body =
    page?.content?.trim() ||
    "MAYRA ETHNIC brings together contemporary silhouettes and traditional Indian craftsmanship for festive occasions, weddings, and everyday elegance.";

  return (
    <section
      aria-labelledby="home-brand-story-heading"
      className="relative overflow-hidden border-t border-mayra-orange/15 bg-[#FFF8F2] py-20 sm:py-24 lg:py-28"
    >
      {/* Subtle Mughal-inspired geometric corner rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-10 h-px w-full bg-gradient-to-r from-transparent via-mayra-orange/30 to-transparent" />
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mayra-orange">
            Editorial · Brand Story
          </p>
          <h2
            id="home-brand-story-heading"
            className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-mayra-ink sm:text-4xl"
          >
            {heading}
          </h2>
          <span className="mt-5 block h-0.5 w-14 bg-mayra-orange" aria-hidden="true" />
        </div>

        <div className="lg:col-span-7">
          <p className="max-w-2xl whitespace-pre-line text-base leading-relaxed text-slate-700 sm:text-lg">
            {body}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/about"
              className="inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
            >
              Our Story
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300/80 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition hover:border-mayra-orange/45 hover:text-mayra-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
            >
              Read Journal
            </Link>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mt-12 h-px w-full bg-gradient-to-r from-transparent via-mayra-orange/30 to-transparent" />
      </div>
    </section>
  );
}
