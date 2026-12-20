import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/showroom/Navbar";

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200/80 pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
            Secure Checkout
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Checkout</h1>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/70 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              1. Delivery Address
            </h2>
            <p className="mt-2 text-xs text-slate-500">
              Validates Indian 6-digit PIN codes and 10-digit mobile numbers on the server.
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <input placeholder="Full Name" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
              <input placeholder="Mobile Number" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
              <input placeholder="Address Line 1" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="City" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
                <input placeholder="PIN Code" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/70 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              2. Payment Verification
            </h2>
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-mayra-orange-soft/60 p-3 text-xs text-slate-700">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mayra-orange" strokeWidth={1.75} />
              <span>
                Totals, GST, and discounts are calculated on the backend. Razorpay orders are created and verified server-side via HMAC-SHA256.
              </span>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Configure <code className="rounded bg-slate-100 px-1">RAZORPAY_KEY_ID</code>,{" "}
              <code className="rounded bg-slate-100 px-1">RAZORPAY_KEY_SECRET</code>, and{" "}
              <code className="rounded bg-slate-100 px-1">RAZORPAY_WEBHOOK_SECRET</code> to activate live test payments.
            </p>
            <Link
              href="/cart"
              className="mt-6 inline-block rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:border-mayra-orange/50"
            >
              ← Back to Cart
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
