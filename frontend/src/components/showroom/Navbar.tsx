"use client";

import Link from "next/link";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { Search, ShoppingBag } from "lucide-react";

export function Navbar() {
  const { isLoaded, isSignedIn } = useAuth();
  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-white/20"
      style={{
        backgroundColor: "#fb4d00",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          id="mayra-navbar-logo"
          href="/"
          className="flex items-center justify-center transition hover:opacity-95"
        >
          <img
            src="/mayra-logo-horizontal.jpg"
            alt="MAYRA ETHNIC"
            className="h-12 w-auto object-contain"
          />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-xs font-bold uppercase tracking-[0.18em] text-white md:flex"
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

        <div className="flex items-center gap-2.5">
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
                className="rounded-lg border border-white/40 bg-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white/25"
              >
                Sign In
              </button>
            </SignInButton>
          )}
          {isLoaded && isSignedIn && <UserButton />}
        </div>
      </div>
    </header>
  );
}
