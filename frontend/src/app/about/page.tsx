import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

export const metadata = {
  title: "About",
  description: "Learn about MAYRA ETHNIC and our craftsmanship.",
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <section className="mx-auto max-w-4xl px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">
          Our Story
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          About MAYRA ETHNIC
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          MAYRA ETHNIC brings together contemporary silhouettes and traditional Indian
          craftsmanship for festive occasions, weddings, and everyday elegance.
        </p>
        <div className="mt-8">
          <Link
            href="/shop"
            className="inline-block rounded-lg bg-mayra-orange px-5 py-2 text-sm font-medium text-white"
          >
            Explore the Shop
          </Link>
        </div>
      </section>
    </main>
  );
}
