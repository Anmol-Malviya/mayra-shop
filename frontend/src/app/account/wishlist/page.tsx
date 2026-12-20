import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

export default function WishlistPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <Link href="/account" className="text-xs font-medium text-mayra-orange hover:underline">← Account</Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Wishlist</h1>
        <p className="mt-4 rounded-xl border border-slate-200/70 p-6 text-sm text-slate-500">
          Persisted via <code className="rounded bg-slate-100 px-1 text-xs">/api/v1/wishlist</code> for authenticated Clerk users.
        </p>
      </main>
    </div>
  );
}
