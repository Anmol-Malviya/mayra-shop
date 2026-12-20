import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

export const metadata = {
  title: "Journal",
  description: "Stories, styling guides, and craftsmanship notes from MAYRA ETHNIC.",
};

export default function JournalPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">
          Editorial
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          Journal
        </h1>

        <div className="mt-8 rounded-2xl border border-slate-200/70 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">
            Styling notes and craftsmanship stories are coming soon.
          </p>
          <Link
            href="/shop"
            className="mt-4 inline-block rounded-lg bg-mayra-orange px-5 py-2 text-sm font-medium text-white"
          >
            Explore the Shop
          </Link>
        </div>
      </section>
    </main>
  );
}
