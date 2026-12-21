import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Banner } from "@/lib/types";

interface HomePromotionsProps {
  banners: Banner[];
}

/**
 * Renders only active, schedule-valid CMS promotional banners from
 * GET /api/v1/banners. Returns null when no active promotion exists so
 * zero fabricated discounts, coupons, or deadlines are ever displayed.
 */
export function HomePromotions({ banners }: HomePromotionsProps) {
  if (banners.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-promotions-heading"
      className="border-t border-slate-200/70 bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="home-promotions-heading" className="sr-only">
          Current Promotions
        </h2>
        <div className={`grid gap-6 ${banners.length > 1 ? "md:grid-cols-2" : "grid-cols-1"}`}>
          {banners.map((banner) => {
            const href = banner.destinationUrl?.trim() || "/shop";
            const isExternal = /^https?:\/\//i.test(href);
            const cardBody = (
              <div className="group relative overflow-hidden rounded-2xl border border-slate-200/70 bg-[#FFF8F2] transition duration-300 hover:border-mayra-orange/45 hover:shadow-[0_14px_34px_rgba(20,20,20,0.06)]">
                <div className="relative aspect-[16/7] w-full overflow-hidden">
                  <Image
                    src={banner.imageUrl}
                    alt={banner.altText || banner.title}
                    fill
                    sizes={banners.length > 1 ? "(max-width: 768px) 100vw, 50vw" : "100vw"}
                    className="object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-8">
                    <p className="text-lg font-semibold tracking-tight text-white sm:text-2xl">
                      {banner.title}
                    </p>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/95 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-mayra-ink transition group-hover:bg-mayra-orange group-hover:text-white">
                      Explore
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                  </div>
                </div>
              </div>
            );

            return isExternal ? (
              <a
                key={banner._id}
                href={href}
                rel="noopener noreferrer"
                className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
              >
                {cardBody}
              </a>
            ) : (
              <Link
                key={banner._id}
                href={href}
                className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
              >
                {cardBody}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
