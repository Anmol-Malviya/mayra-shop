import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";
import { fetchCollections } from "@/lib/api";

export const metadata = {
  title: "Collections",
  description: "Explore curated ethnic wear collections from MAYRA ETHNIC.",
};

export default async function CollectionsPage() {
  const collections = await fetchCollections();

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">
          Curated Edits
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          Collections
        </h1>

        {collections.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200/70 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">
              No collections are available right now. Browse the full catalog instead.
            </p>
            <Link
              href="/shop"
              className="mt-4 inline-block rounded-lg bg-mayra-orange px-5 py-2 text-sm font-medium text-white"
            >
              Shop All
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((collection) => (
              <Link
                key={collection._id}
                href={`/shop?collection=${encodeURIComponent(collection.slug)}`}
                className="group rounded-xl border border-slate-200/70 bg-white p-6 transition hover:border-mayra-orange/50"
              >
                <h2 className="text-lg font-semibold text-slate-900 group-hover:text-mayra-orange">
                  {collection.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {collection.description || "Explore pieces from this collection."}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
