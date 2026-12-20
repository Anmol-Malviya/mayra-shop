import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";
import { OrdersClient } from "@/components/account/OrdersClient";

export default function OrdersPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <Link href="/account" className="text-xs font-medium text-mayra-orange hover:underline">← Account</Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Orders &amp; Tracking</h1>
        <OrdersClient />
      </main>
    </div>
  );
}
