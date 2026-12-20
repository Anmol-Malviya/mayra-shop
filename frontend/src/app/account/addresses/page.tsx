import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";
import { AddressesClient } from "@/components/account/AddressesClient";

export default function AddressesPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <Link href="/account" className="text-xs font-medium text-mayra-orange hover:underline">← Account</Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Saved Addresses</h1>
        <AddressesClient />
      </main>
    </div>
  );
}
