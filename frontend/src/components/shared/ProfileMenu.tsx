"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { Heart, LayoutDashboard, LogOut, MapPin, Package, User as UserIcon } from "lucide-react";

interface ProfileMenuProps {
  variant?: "light" | "dark";
}

export function ProfileMenu({ variant = "light" }: ProfileMenuProps) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    "Account";
  const email = user?.primaryEmailAddress?.emailAddress ?? "";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const avatarUrl = user?.imageUrl;

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open profile menu"
        aria-expanded={open}
        className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border transition ${
          variant === "dark"
            ? "border-white/50 bg-white/15 text-white hover:bg-white/25"
            : "border-slate-200 bg-slate-100 text-slate-800 hover:border-mayra-orange/50"
        }`}
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
        ) : (
          <span className="text-xs font-semibold">{initials || <UserIcon className="h-4 w-4" />}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white text-left font-normal normal-case tracking-normal text-slate-900 shadow-[0_12px_36px_rgba(0,0,0,0.12)]">
          <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-50 text-mayra-orange">
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm font-semibold">{initials || "U"}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
              {email && <p className="truncate text-xs text-slate-500">{email}</p>}
            </div>
          </div>

          <nav className="py-1.5">
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 transition hover:bg-orange-50 hover:text-mayra-orange"
            >
              <LayoutDashboard className="h-4 w-4" />
              My Account
            </Link>
            <Link
              href="/account/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 transition hover:bg-orange-50 hover:text-mayra-orange"
            >
              <UserIcon className="h-4 w-4" />
              Profile Management
            </Link>
            <Link
              href="/account/orders"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 transition hover:bg-orange-50 hover:text-mayra-orange"
            >
              <Package className="h-4 w-4" />
              My Orders
            </Link>
            <Link
              href="/account/wishlist"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 transition hover:bg-orange-50 hover:text-mayra-orange"
            >
              <Heart className="h-4 w-4" />
              Wishlist
            </Link>
            <Link
              href="/account/addresses"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 transition hover:bg-orange-50 hover:text-mayra-orange"
            >
              <MapPin className="h-4 w-4" />
              Saved Addresses
            </Link>
          </nav>

          <div className="border-t border-slate-100 py-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void signOut({ redirectUrl: "/" });
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-red-600 transition hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
