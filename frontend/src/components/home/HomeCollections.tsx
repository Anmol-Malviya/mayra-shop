import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Collection } from "@/lib/types";

interface HomeCollectionsProps {
  collections: Collection[];
}

export function HomeCollections({ collections }: HomeCollectionsProps) {
  const featured = collections.filter((c) => c.featured);
  const displayList = featured.length > 0 ? featured : collections;

  return (
    <section
      aria-labelledby="home-collections-heading"
      className="border-t border-slate-200/70 bg-[#FFF8F2] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-mayra-orange/15 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mayra-orange">
              Curated Edits
            </p>
            <h2
              id="home-collections-heading"
              className="mt-2 text-2xl font-semibold tracking-tight text-mayra-ink sm:text-3xl lg:text-4xl"
            >
              Featured Collections
            </h2>
          </div>
          <Link
            href="/collections"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-700 transition hover:text-mayra-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mayra-orange"
          >
            All Collections
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        {displayList.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200/70 bg-white px-6 py-12 text-center">
            <p className="text-sm text-slate-600">
              No featured collections are currently published.
            </p>
            <Link
              href="/collections"
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition hover:border-mayra-orange/40 hover:text-mayra-orange"
            >
              View Collections
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        ) : (
          <div
            className={`mt-10 grid gap-6 ${
              displayList.length === 1
                ? "grid-cols-1"
                : displayList.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {displayList.map((collection, index) => {
              const hasImage = Boolean(collection.imageUrl);
              return (
                <Link
                  key={collection._id}
                  href={`/shop?collection=${encodeURIComponent(collection.slug)}`}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_8px_30px_rgba(20,20,20,0.03)] transition duration-300 hover:-translate-y-0.5 hover:border-mayra-orange/45 hover:shadow-[0_16px_40px_rgba(20,20,20,0.07)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange ${
                    index === 0 && displayList.length === 2 ? "md:col-span-1" : ""
                  }`}
                >
                  {hasImage ? (
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <Image
                        src={collection.imageUrl!}
                        alt={collection.name}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-top transition duration-500 ease-out group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent opacity-80" />
                    </div>
                  ) : (
                    <div className="flex aspect-[4/3] w-full flex-col justify-between border-b border-mayra-orange/10 bg-gradient-to-br from-mayra-orange-soft via-[#FFF8F2] to-white p-6">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-mayra-orange">
                        Collection {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="text-2xl font-semibold tracking-tight text-mayra-ink/90">
                        {collection.name}
                      </p>
                      <span className="h-px w-12 bg-mayra-orange/45 transition-all duration-300 group-hover:w-20" />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {collection.featured && (
                          <span className="rounded-md bg-mayra-orange-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-mayra-orange">
                            Featured
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 text-xl font-semibold tracking-tight text-mayra-ink transition group-hover:text-mayra-orange">
                        {collection.name}
                      </h3>
                      {collection.description && (
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {collection.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 transition group-hover:text-mayra-orange">
                      <span>Explore Collection</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                        strokeWidth={1.75}
                      />
                    </div>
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
