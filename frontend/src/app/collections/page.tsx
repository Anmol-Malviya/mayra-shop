import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { Navbar } from "@/components/showroom/Navbar";
import { fetchCollections } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Collections",
  description: "Explore curated ethnic wear collections from MAYRA ETHNIC.",
};

export default async function CollectionsPage() {
  const collections = await fetchCollections();

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">
              Curated Edits
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Collections
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
              Thoughtfully tailored seasonal edits crafted for celebrations, weddings, and everyday elegance.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-mayra-orange/40 hover:text-mayra-orange"
          >
            Browse All Pieces
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        {collections.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200/70 bg-white p-12 text-center shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200/70 bg-slate-50 text-slate-400">
              <Layers className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              No collections available
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Check back soon for new curated edits, or explore the full catalog.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-95"
            >
              Shop All
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((collection, index) => (
              <Link
                key={collection._id}
                href={`/shop?collection=${encodeURIComponent(collection.slug)}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-7 shadow-[0_8px_30px_rgb(0,0,0,0.03)] transition hover:border-mayra-orange/40 hover:shadow-[0_12px_36px_rgb(0,0,0,0.06)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      0{index + 1}
                    </span>
                    {collection.featured && (
                      <span className="rounded-lg border border-mayra-orange/20 bg-mayra-orange-soft px-2.5 py-0.5 text-[11px] font-medium text-mayra-orange">
                        Featured
                      </span>
                    )}
                  </div>
                  <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-900 transition group-hover:text-mayra-orange">
                    {collection.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {collection.description || "Explore curated pieces from this collection."}
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-medium text-slate-700 transition group-hover:text-mayra-orange">
                  <span>Explore Collection</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
