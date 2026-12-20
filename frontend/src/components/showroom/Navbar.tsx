"use client";

import Link from "next/link";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { Search, ShoppingBag } from "lucide-react";

export function Navbar() {
  const { isLoaded, isSignedIn } = useAuth();
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg border border-mayra-orange/20 bg-mayra-orange-soft px-3.5 py-1.5 text-mayra-orange transition hover:bg-mayra-orange hover:text-white"
        >
          <span className="text-sm font-semibold tracking-[0.24em]">MAYRA</span>
          <span className="text-[10px] font-medium tracking-[0.2em] opacity-80">ETHNIC</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
          <Link href="/shop" className="transition hover:text-mayra-orange">Shop</Link>
          <Link href="/collections" className="transition hover:text-mayra-orange">Collections</Link>
          <Link href="/journal" className="transition hover:text-mayra-orange">Journal</Link>
          <Link href="/about" className="transition hover:text-mayra-orange">About</Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/search"
            aria-label="Search catalog"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 text-slate-700 transition hover:border-mayra-orange/40 hover:text-mayra-orange"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} />
          </Link>
          <Link
            href="/cart"
            aria-label="Shopping cart"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 text-slate-700 transition hover:border-mayra-orange/40 hover:text-mayra-orange"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
          </Link>
          {isLoaded && !isSignedIn && (
            <SignInButton mode="modal">
              <button
                type="button"
                className="rounded-lg border border-mayra-orange/30 bg-mayra-orange-soft px-3 py-1.5 text-xs font-medium text-mayra-orange transition hover:bg-mayra-orange hover:text-white"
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
