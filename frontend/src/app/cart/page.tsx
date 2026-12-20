import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Navbar } from "@/components/showroom/Navbar";

export default function CartPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Shopping Cart</h1>
        <div className="mt-8 rounded-2xl border border-slate-200/70 bg-white p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-mayra-orange-soft text-mayra-orange">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Your cart is empty</h2>
          <p className="mt-2 text-sm text-slate-500">
            Cart items are persisted via <code className="rounded bg-slate-100 px-1 text-xs">/api/v1/cart</code> with server-side price validation.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/shop"
              className="rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep"
            >
              Continue Shopping
            </Link>
            <Link
              href="/checkout"
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:border-mayra-orange/50"
            >
              Checkout
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
