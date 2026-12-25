import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Collection } from "@/lib/types";

interface HomeCollectionsProps {
  collections: Collection[];
}

const FALLBACK_IMAGES = [
  "/collections/collection-festive.webp",
  "/collections/collection-royal-wedding.webp",
  "/products/mens-indowestern-navy.webp",
  "/products/mens-sherwani-maroon.webp",
  "/products/mens-bandi-mustard.webp",
  "/products/mens-nehru-charcoal.webp",
];

function resolveCollectionImage(collection: Collection, index: number): string {
  const key = `${collection.slug} ${collection.name}`.toLowerCase();
  if (key.includes("festive") || key.includes("kurta") || key.includes("diwali")) {
    return "/collections/collection-festive.webp";
  }
  if (key.includes("wedding") || key.includes("royal") || key.includes("sherwani")) {
    return "/collections/collection-royal-wedding.webp";
  }
  if (collection.imageUrl) return collection.imageUrl;
  return FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
}

export function HomeCollections({ collections }: HomeCollectionsProps) {
  const featured = collections.filter((c) => c.featured);
  const displayList = featured.length > 0 ? featured : collections;

  return (
    <section
      id="collections"
      aria-labelledby="home-collections-heading"
      className="bg-white py-10 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Minimal editorial header */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200/70 pb-4 sm:flex-row sm:items-end sm:gap-4 sm:pb-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-mayra-orange">
              Curated Edits
            </p>
            <h2
              id="home-collections-heading"
              className="mt-2 font-serif text-3xl font-normal tracking-tight text-mayra-ink sm:text-4xl"
            >
              Featured <span className="text-mayra-orange">Collections</span>
            </h2>
          </div>

          <Link
            href="/shop"
            className="group inline-flex w-fit items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-slate-700 transition-colors hover:text-mayra-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mayra-orange"
          >
            All Products
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
              strokeWidth={1.75}
            />
          </Link>
        </div>

        {displayList.length === 0 ? (
          <div className="mt-10 rounded-xl bg-[#FAF7F4] px-6 py-14 text-center">
            <p className="text-sm text-slate-600">
              No featured collections are currently published.
            </p>
          </div>
        ) : (
          <div
            className={`mt-5 grid gap-3 sm:mt-10 sm:gap-6 lg:gap-7 ${
              displayList.length === 1
                ? "grid-cols-1"
                : displayList.length === 2
                  ? "grid-cols-2 md:grid-cols-2"
                  : "grid-cols-2 md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {displayList.map((collection, index) => {
              const imageSrc = resolveCollectionImage(collection, index);
              return (
                <Link
                  key={collection._id}
                  href={`/shop?collection=${encodeURIComponent(collection.slug)}`}
                  className="group relative block aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#FAF7F4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange lg:aspect-[4/3]"
                >
                  <Image
                    src={imageSrc}
                    alt={collection.name}
                    fill
                    sizes={
                      displayList.length === 2
                        ? "(max-width: 768px) 50vw, 50vw"
                        : "(max-width: 768px) 50vw, (max-width: 1024px) 50vw, 33vw"
                    }
                    className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />

                  {/* Subtle bottom scrim for editorial legibility */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent transition-opacity duration-500 group-hover:from-black/80"
                  />

                  {/* Small, refined orange collection badge */}
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center rounded-md bg-mayra-orange/95 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.16em] text-white backdrop-blur-sm sm:left-6 sm:top-6 sm:px-2.5 sm:py-1 sm:text-[10px]">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  {/* Overlaid serif title, description & animated arrow */}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:gap-4 sm:p-7">
                    <div className="min-w-0">
                      <h3 className="font-serif text-base font-normal leading-tight tracking-tight text-white sm:text-3xl">
                        {collection.name}
                      </h3>
                      {collection.description && (
                        <p className="mt-1.5 hidden max-w-sm text-xs leading-relaxed text-white/80 sm:line-clamp-2 sm:block sm:text-sm">
                          {collection.description}
                        </p>
                      )}
                    </div>

                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-sm transition-all duration-300 group-hover:border-mayra-orange group-hover:bg-mayra-orange sm:h-9 sm:w-9">
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-4 sm:w-4"
                        strokeWidth={1.75}
                      />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
