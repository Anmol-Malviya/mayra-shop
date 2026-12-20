import { Navbar } from "@/components/showroom/Navbar";
import { CartClient } from "@/components/cart/CartClient";

export default function CartPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Shopping Cart</h1>
        <CartClient />
      </main>
    </div>
  );
}
