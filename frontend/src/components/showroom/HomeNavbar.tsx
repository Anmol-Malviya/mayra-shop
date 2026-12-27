"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { ProfileMenu } from "@/components/shared/ProfileMenu";
import { Menu, ShoppingBag, X } from "lucide-react";
import gsap from "gsap";

let hasPlayedInMemory = false;

export function HomeNavbar() {
  const { isLoaded, isSignedIn } = useAuth();
  const [introDone, setIntroDone] = useState(hasPlayedInMemory);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [cartBounce, setCartBounce] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const onCartUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<{ delta?: number; count?: number }>;
      if (typeof customEvent.detail?.count === "number") {
        setCartCount(Math.max(0, customEvent.detail.count));
      } else {
        const delta = customEvent.detail?.delta ?? 1;
        setCartCount((prev) => Math.max(0, prev + delta));
      }
      setCartBounce(true);
      window.setTimeout(() => setCartBounce(false), 380);
    };
    window.addEventListener("mayra:cart-updated", onCartUpdated);
    return () => window.removeEventListener("mayra:cart-updated", onCartUpdated);
  }, []);

  const completeIntro = useCallback(() => {
    hasPlayedInMemory = true;
    setIntroDone(true);
  }, []);

  const handleSkip = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.progress(1);
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    completeIntro();
  }, [completeIntro]);

  useEffect(() => {
    const panel = panelRef.current;
    const logo = logoRef.current;
    if (!panel || !logo) return;

    const applySettledLayout = () => {
      const isMobileNow = window.innerWidth < 640;
      gsap.set(panel, { height: 46 });
      gsap.set(logo, {
        top: isMobileNow ? 8 : 7,
        left: "50%",
        xPercent: -50,
        yPercent: 0,
        scale: 1,
        opacity: 1,
        height: isMobileNow ? 42 : 62,
        width: "auto",
      });
    };

    if (hasPlayedInMemory) {
      applySettledLayout();
      window.addEventListener("resize", applySettledLayout);
      return () => window.removeEventListener("resize", applySettledLayout);
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      applySettledLayout();
      completeIntro();
      window.addEventListener("resize", applySettledLayout);
      return () => window.removeEventListener("resize", applySettledLayout);
    }

    const tl = gsap.timeline({
      onComplete: completeIntro,
    });
    timelineRef.current = tl;

    const isMobile = window.innerWidth < 640;

    // Initial State A: Full-screen orange navbar + large centered logo
    gsap.set(panel, { height: "100svh" });
    gsap.set(logo, {
      top: "50%",
      left: "50%",
      xPercent: -50,
      yPercent: -50,
      height: isMobile ? 165 : 240,
      width: "auto",
      opacity: 0,
      scale: 0.88,
      y: 15,
    });

    // Phase 1: Logo entrance
    tl.to(logo, {
      opacity: 1,
      scale: 1,
      y: 0,
      duration: 0.4,
      ease: "power3.out",
    });

    // Phase 2: Hold so the animated SVG logo completes its draw-in sequence
    tl.to({}, { duration: 1.3 });

    // Phase 3: Synchronized vertical contraction + logo travel into central pocket
    tl.to(
      panel,
      {
        height: 46,
        duration: 0.8,
        ease: "power3.inOut",
      },
      "morph"
    );

    tl.to(
      logo,
      {
        top: isMobile ? 8 : 7,
        yPercent: 0,
        height: isMobile ? 42 : 62,
        duration: 0.8,
        ease: "power3.inOut",
      },
      "morph"
    );

    const onResize = () => {
      if (hasPlayedInMemory) {
        applySettledLayout();
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      if (timelineRef.current) {
        timelineRef.current.kill();
        timelineRef.current = null;
      }
    };
  }, [completeIntro]);

  return (
    <>
      {/* Layout spacer so hero section never jumps */}
      <div className="h-[92px] w-full shrink-0 sm:h-[98px]" aria-hidden="true" />

      <header className="fixed top-0 left-0 z-[100] w-full select-none">
        {/* Single Continuous Orange Navbar Surface (100svh -> 46px) */}
        <div
          ref={panelRef}
          className="relative w-full"
          style={{
            height: hasPlayedInMemory ? 46 : "100svh",
            backgroundColor: "#fb4d00",
            filter: "drop-shadow(0 6px 14px rgba(154, 46, 0, 0.18))",
          }}
        >
          {/* Seamless single-color curved crest (zero seam at any screen width) */}
          <div className="pointer-events-none absolute inset-x-0 top-[calc(100%-46px)] z-[108] flex w-full items-start">
            <div className="h-[46px] flex-1" style={{ backgroundColor: "#fb4d00" }} />
            <div className="relative h-[78px] w-[240px] shrink-0 sm:h-[96px] sm:w-[340px]">
              <svg
                viewBox="0 0 240 96"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="block h-full w-full"
                preserveAspectRatio="none"
              >
                <path
                  d="M0 0 H240 V46 H212 C184 46, 176 94, 150 94 H90 C64 94, 56 46, 28 46 H0 Z"
                  fill="#fb4d00"
                />
              </svg>
            </div>
            <div className="h-[46px] flex-1" style={{ backgroundColor: "#fb4d00" }} />
          </div>

          {/* Navigation Controls below orange bar (matching reference layout) */}
          {introDone && (
            <nav
              aria-label="Primary"
              className="pointer-events-auto absolute inset-x-0 top-[46px] z-[100] flex h-[46px] items-center justify-between bg-gradient-to-b from-white via-white/95 to-white/0 px-4 sm:h-[52px] sm:px-8 lg:px-12"
            >
              {/* Left nav buttons */}
              <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-800 sm:gap-5 lg:gap-7">
                <button
                  type="button"
                  aria-label="Toggle navigation menu"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center justify-center rounded-lg p-1.5 text-slate-800 transition hover:bg-orange-50 hover:text-[#fb4d00] md:hidden"
                >
                  {menuOpen ? <X className="h-4 w-4" strokeWidth={2} /> : <Menu className="h-4 w-4" strokeWidth={2} />}
                </button>
                <Link href="/shop" className="hidden transition hover:text-[#fb4d00] md:inline">
                  Shop
                </Link>
                <Link href="/#collections" className="hidden transition hover:text-[#fb4d00] md:inline">
                  Collections
                </Link>
                <Link href="/shop?category=kurtas" className="hidden transition hover:text-[#fb4d00] lg:inline">
                  Kurtas
                </Link>
                <Link href="/shop?category=sherwanis" className="hidden transition hover:text-[#fb4d00] lg:inline">
                  Sherwanis
                </Link>
                <Link href="/journal" className="hidden transition hover:text-[#fb4d00] md:inline">
                  Journal
                </Link>
              </div>

              {/* Right nav buttons + cart + account */}
              <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-800 sm:gap-5 lg:gap-6">
                <Link href="/account/wishlist" className="hidden transition hover:text-[#fb4d00] lg:inline">
                  Wishlist
                </Link>
                <Link href="/account/orders" className="hidden transition hover:text-[#fb4d00] lg:inline">
                  Orders
                </Link>
                <Link href="/about" className="hidden transition hover:text-[#fb4d00] md:inline">
                  About
                </Link>
                <Link
                  id="mayra-navbar-cart"
                  href="/cart"
                  aria-label="Shopping cart"
                  className={`relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-800 transition hover:bg-orange-50 hover:text-[#fb4d00] ${
                    cartBounce ? "scale-125 text-[#fb4d00]" : "scale-100"
                  }`}
                >
                  <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  {cartCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#fb4d00] px-1 text-[9px] font-bold leading-none text-white shadow-sm">
                      {cartCount}
                    </span>
                  )}
                </Link>
                {isLoaded && !isSignedIn && (
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="rounded-lg bg-[#fb4d00] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-sm transition hover:bg-[#e04400]"
                    >
                      Sign In
                    </button>
                  </SignInButton>
                )}
                {isLoaded && isSignedIn && (
                  <ProfileMenu variant="light" />
                )}
              </div>
            </nav>
          )}

          {/* Animated SVG MAYRA ETHNIC Logo (starts large in loader, shrinks smoothly into navbar) */}
          <Link href="/" aria-label="MAYRA ETHNIC Home" className="contents">
            <img
              ref={logoRef}
              id="mayra-navbar-logo"
              src="/brand/mayra-loading-logo.svg"
              alt="MAYRA ETHNIC"
              className={`absolute left-1/2 z-[110] w-auto cursor-pointer object-contain will-change-transform ${hasPlayedInMemory
                ? "top-[8px] h-[42px] sm:top-[7px] sm:h-[62px]"
                : "top-1/2 h-[165px] sm:h-[240px]"
                }`}
            />
          </Link>
        </div>

        {/* Mobile slide-down drawer for all navigation options */}
        {introDone && menuOpen && (
          <div className="pointer-events-auto fixed inset-x-0 top-[92px] z-[115] max-h-[calc(100svh-92px)] overflow-y-auto border-b border-slate-200/80 bg-white/95 px-5 py-5 shadow-[0_12px_36px_rgb(0,0,0,0.08)] backdrop-blur-md md:hidden">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {[
                { label: "Shop All", href: "/shop" },
                { label: "Collections", href: "/#collections" },
                { label: "Kurtas", href: "/shop?category=kurtas" },
                { label: "Sherwanis", href: "/shop?category=sherwanis" },
                { label: "Journal", href: "/journal" },
                { label: "About", href: "/about" },
                { label: "My Orders", href: "/account/orders" },
                { label: "Wishlist", href: "/account/wishlist" },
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

        {/* Minimal Skip Intro Control */}
        {!introDone && (
          <button
            type="button"
            onClick={handleSkip}
            className="fixed right-6 bottom-6 z-[120] cursor-pointer text-xs font-medium tracking-[0.2em] text-white/80 uppercase transition hover:text-white focus:outline-none focus:ring-1 focus:ring-white/60"
          >
            Skip Intro
          </button>
        )}
      </header>
    </>
  );
}
