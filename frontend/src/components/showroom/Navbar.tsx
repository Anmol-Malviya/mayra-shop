"use client";

import { useState } from "react";
import Link from "next/link";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { ProfileMenu } from "@/components/shared/ProfileMenu";
import { Menu, Search, ShoppingBag, X } from "lucide-react";

export function Navbar() {
  const { isLoaded, isSignedIn } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-white/20"
      style={{
        backgroundColor: "#fb4d00",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white transition hover:bg-white/20 md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" strokeWidth={2} /> : <Menu className="h-4 w-4" strokeWidth={2} />}
          </button>

          <Link
            id="mayra-navbar-logo"
            href="/"
            className="flex min-w-0 items-center justify-center transition hover:opacity-95"
          >
            <img
              src="/mayra-logo-horizontal.jpg"
              alt="MAYRA ETHNIC"
              className="h-8 w-auto max-w-[112px] object-contain min-[360px]:h-9 min-[360px]:max-w-[140px] sm:h-11 sm:max-w-[190px] md:h-12 md:max-w-none"
            />
          </Link>
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-xs font-bold uppercase tracking-[0.18em] text-white md:flex lg:gap-7"
        >
          <Link href="/shop" className="transition hover:text-white/75">
            Shop
          </Link>
          <Link href="/collections" className="transition hover:text-white/75">
            Collections
          </Link>
          <Link href="/journal" className="transition hover:text-white/75">
            Journal
          </Link>
          <Link href="/about" className="transition hover:text-white/75">
            About
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <Link
            href="/shop"
            aria-label="Search catalog"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} />
          </Link>
          <Link
            href="/cart"
            aria-label="Shopping cart"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
          </Link>
          {isLoaded && !isSignedIn && (
            <SignInButton mode="modal">
              <button
                type="button"
                className="whitespace-nowrap rounded-lg border border-white/40 bg-white/15 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-white/25 sm:px-3 sm:text-xs sm:tracking-[0.14em]"
              >
                Sign In
              </button>
            </SignInButton>
          )}
          {isLoaded && isSignedIn && <ProfileMenu variant="dark" />}
        </div>
      </div>

      {menuOpen && (
        <div className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-white/15 bg-white/95 px-4 py-4 shadow-[0_12px_36px_rgb(0,0,0,0.08)] backdrop-blur-md md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {[
              { label: "Shop All", href: "/shop" },
              { label: "Collections", href: "/collections" },
              { label: "Journal", href: "/journal" },
              { label: "About", href: "/about" },
              { label: "My Orders", href: "/account/orders" },
              { label: "Wishlist", href: "/account/wishlist" },
              { label: "Saved Addresses", href: "/account/addresses" },
              { label: "Cart", href: "/cart" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-mayra-orange-soft hover:text-mayra-orange"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
