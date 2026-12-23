import Link from "next/link";
import { Navbar } from "@/components/showroom/Navbar";

export default function AccountPage() {
  const links = [
    { href: "/account/profile", label: "Profile Management" },
    { href: "/account/orders", label: "Orders & Tracking" },
    { href: "/account/wishlist", label: "Wishlist" },
    { href: "/account/addresses", label: "Saved Addresses" },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">Account</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">My Account</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-slate-200/70 p-6 transition hover:border-mayra-orange/40"
            >
              <p className="text-sm font-semibold text-slate-900">{item.label}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
