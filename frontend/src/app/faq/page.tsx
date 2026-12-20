import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

export const metadata = {
  title: "FAQ",
  description: "Frequently asked questions about MAYRA ETHNIC orders, shipping, and returns.",
};

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <section className="mx-auto max-w-4xl px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">
          Help Center
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          Frequently Asked Questions
        </h1>
        <div className="mt-8 space-y-4">
          <div className="rounded-xl border border-slate-200/70 p-5">
            <h2 className="text-sm font-semibold text-slate-900">How are payments secured?</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              All payments are processed securely through Razorpay and verified server-side before an order is confirmed.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-5">
            <h2 className="text-sm font-semibold text-slate-900">Where can I track my order?</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Visit your{" "}
              <Link href="/account/orders" className="text-mayra-orange underline">
                Orders page
              </Link>{" "}
              to check real-time order and payment status.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
