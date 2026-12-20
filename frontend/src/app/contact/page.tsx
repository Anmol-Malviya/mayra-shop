import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

export const metadata = {
  title: "Contact",
  description: "Get in touch with MAYRA ETHNIC.",
};

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <section className="mx-auto max-w-4xl px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">
          Support
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          Contact Us
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          For order support, sizing help, or showroom inquiries, reach out to our team.
        </p>
        <div className="mt-8">
          <Link
            href="/account/orders"
            className="inline-block rounded-lg bg-mayra-orange px-5 py-2 text-sm font-medium text-white"
          >
            View My Orders
          </Link>
        </div>
      </section>
    </main>
  );
}
