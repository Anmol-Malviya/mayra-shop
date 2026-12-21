import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Category } from "@/lib/types";

interface HomeCategoriesProps {
  categories: Category[];
}

export function HomeCategories({ categories }: HomeCategoriesProps) {
  return (
    <section
      aria-labelledby="home-categories-heading"
      className="border-t border-slate-200/70 bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/70 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mayra-orange">
              Explore by Silhouette
            </p>
            <h2
              id="home-categories-heading"
              className="mt-2 text-2xl font-semibold tracking-tight text-mayra-ink sm:text-3xl lg:text-4xl"
            >
              Featured Categories
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-700 transition hover:text-mayra-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mayra-orange"
          >
            Browse All
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        {categories.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200/70 bg-mayra-orange-soft/30 px-6 py-12 text-center">
            <p className="text-sm text-slate-600">
              Categories are currently unavailable. Explore the full catalogue instead.
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep"
            >
              Go to Shop
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {categories.map((category, idx) => (
              <Link
                key={category._id}
                href={`/shop?category=${encodeURIComponent(category.slug)}`}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-[#FFF8F2] transition duration-300 hover:-translate-y-0.5 hover:border-mayra-orange/45 hover:shadow-[0_14px_34px_rgba(20,20,20,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-mayra-orange-soft/60">
                  {category.imageUrl ? (
                    <Image
                      src={category.imageUrl}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover object-top transition duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between p-5 sm:p-6">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-mayra-orange/80">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="relative flex flex-1 items-center justify-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-mayra-orange/25 bg-white/80 text-3xl font-light tracking-tight text-mayra-orange shadow-[0_8px_24px_rgba(232,93,4,0.08)] transition duration-300 group-hover:scale-105 sm:h-24 sm:w-24">
                          {category.name.charAt(0)}
                        </div>
                      </div>
                      <span className="h-px w-10 bg-mayra-orange/35 transition-all duration-300 group-hover:w-16" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between bg-white p-4 sm:p-5">
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-mayra-ink transition group-hover:text-mayra-orange">
                      {category.name}
                    </h3>
                    {category.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {category.description}
                      </p>
                    )}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 transition group-hover:text-mayra-orange">
                    Shop Category
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                      strokeWidth={1.75}
                    />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
