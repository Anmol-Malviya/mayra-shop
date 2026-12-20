import { Navbar } from "@/components/showroom/Navbar";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200/80 pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">Secure Checkout</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Checkout</h1>
        </div>
        <CheckoutClient />
      </main>
    </div>
  );
}
