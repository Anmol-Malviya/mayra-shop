"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { SHOWROOM_MODELS, type ShowroomModel } from "@/data/showroomModels";
import { ShowroomRunway } from "@/components/showroom/ShowroomRunway";
import { ProductCard } from "@/components/shop/ProductCard";

export interface ModelRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface CategoryProductSectionProps {
  categorySlug: string;
  categoryLabel: string;
  activeModel?: ShowroomModel | null;
  transitionFromRect?: ModelRect | null;
  products: Product[];
  loading: boolean;
  onExit: () => void;
}

type SortOption = "popularity" | "price_asc" | "price_desc" | "newest";

export function CategoryProductSection({
  categorySlug,
  categoryLabel,
  activeModel = null,
  transitionFromRect = null,
  products,
  loading,
  onExit,
}: CategoryProductSectionProps) {
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedFabric, setSelectedFabric] = useState("");
  const [sort, setSort] = useState<SortOption>("popularity");

  const sectionRef = useRef<HTMLElement>(null);
  const slotContainerRef = useRef<HTMLDivElement>(null);
  const slotImgRef = useRef<HTMLImageElement>(null);
  const flyImgRef = useRef<HTMLImageElement>(null);
  const showcaseTextRef = useRef<HTMLDivElement>(null);
  const catalogueGridRef = useRef<HTMLDivElement>(null);
  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const isReturningRef = useRef(false);

  const [portalReady, setPortalReady] = useState(false);
  const [showFlyLayer, setShowFlyLayer] = useState(Boolean(transitionFromRect));

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    setSelectedColor("");
    setSelectedFabric("");
    isReturningRef.current = false;
  }, [categorySlug]);

  // Two-stage sequential GSAP entrance with strict handoff guarantees:
  // Stage 1: Selected model lifts vertically UPWARD off the runway (0.7s).
  // Stage 2 (strictly after Stage 1): Same model glides LEFTWARD & scrolls into #showcase-model-slot (1.05s).
  useLayoutEffect(() => {
    if (!activeModel) return;
    const sectionEl = sectionRef.current;
    const slotContainerEl = slotContainerRef.current;
    const slotImgEl = slotImgRef.current;
    const textEl = showcaseTextRef.current;
    if (!sectionEl || !slotImgEl) return;

    const heroWrapEl = document.getElementById("showroom-hero-wrapper");

    // Helper: collapse hero cleanly with 0px viewport jump so page starts right at #category-catalogue
    const collapseHeroZeroJump = () => {
      if (heroWrapEl) heroWrapEl.style.display = "none";
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };

    const getHeroScrollHeight = () => {
      if (heroWrapEl && getComputedStyle(heroWrapEl).display !== "none") {
        return heroWrapEl.getBoundingClientRect().height;
      }
      return Math.max(0, sectionEl.getBoundingClientRect().top + window.scrollY);
    };

    const hasValidSourceRect =
      transitionFromRect &&
      transitionFromRect.width > 24 &&
      transitionFromRect.height > 24 &&
      transitionFromRect.left + transitionFromRect.width > 0 &&
      transitionFromRect.left < window.innerWidth;

    if (!hasValidSourceRect || !slotContainerEl || !portalReady) {
      slotImgEl.style.opacity = "1";
      setShowFlyLayer(false);
      collapseHeroZeroJump();
      if (textEl) {
        gsap.fromTo(
          textEl.children,
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, delay: 0.1, ease: "power3.out" },
        );
      }
      return () => {
        if (heroWrapEl) heroWrapEl.style.display = "";
      };
    }

    const flyEl = flyImgRef.current;
    if (!flyEl) {
      slotImgEl.style.opacity = "1";
      setShowFlyLayer(false);
      window.dispatchEvent(new CustomEvent("mayra:flight-cancelled"));
      return;
    }

    let cancelled = false;
    let rafStart = 0;
    let rafSettle = 0;

    // Pre-verify destination box has measurable dimensions
    const preDestRect = slotContainerEl.getBoundingClientRect();
    if (preDestRect.width < 20 || preDestRect.height < 20) {
      slotImgEl.style.opacity = "1";
      setShowFlyLayer(false);
      window.dispatchEvent(new CustomEvent("mayra:flight-cancelled"));
      return;
    }

    const liftDelta = Math.min(130, Math.max(85, transitionFromRect.top - 72));
    const liftedTop = transitionFromRect.top - liftDelta;
    const liftedScale = 1.05;
    const liftedWidth = transitionFromRect.width * liftedScale;
    const liftedHeight = transitionFromRect.height * liftedScale;
    const liftedLeft =
      transitionFromRect.left - (liftedWidth - transitionFromRect.width) / 2;

    // Align fixed flying twin pixel-for-pixel with clicked runway model BEFORE hiding either runway or destination
    setShowFlyLayer(true);
    flyEl.style.opacity = "1";
    flyEl.style.left = "0px";
    flyEl.style.top = "0px";
    flyEl.style.width = `${transitionFromRect.width}px`;
    flyEl.style.height = `${transitionFromRect.height}px`;
    flyEl.style.transform = `translate3d(${transitionFromRect.left}px, ${transitionFromRect.top}px, 0)`;

    if (textEl) {
      gsap.set(textEl.children, { opacity: 0, y: 24 });
    }

    // Confirm flight twin is painted on screen before hiding source runway twin & destination slot
    rafStart = window.requestAnimationFrame(() => {
      if (cancelled) return;
      slotImgEl.style.opacity = "0";
      window.dispatchEvent(
        new CustomEvent("mayra:flight-started", {
          detail: { modelId: activeModel.id },
        }),
      );

      const startScrollY = window.scrollY;
      const targetScrollY = getHeroScrollHeight();
      const stage1 = { p: 0 };
      const stage2 = { p: 0 };

      const tl = gsap.timeline({
        onComplete: () => {
          if (cancelled) return;
          // Collapse hero above & reset scrollY to 0 with 0px visual jump so page starts right at showcase
          collapseHeroZeroJump();
          // 1. Reveal destination image FIRST while flight layer still overlaps it 1:1
          slotImgEl.style.opacity = "1";
          // 2. Confirm destination frame painted before removing temporary flight layer
          rafSettle = window.requestAnimationFrame(() => {
            if (cancelled) return;
            flyEl.style.opacity = "0";
            setShowFlyLayer(false);
            window.dispatchEvent(new CustomEvent("mayra:flight-settled"));
          });
        },
      });
      activeTimelineRef.current = tl;

      // STAGE 1: Vertical upward lift only (no horizontal movement)
      tl.to(stage1, {
        p: 1,
        duration: 0.7,
        ease: "power2.out",
        onUpdate: () => {
          const p = stage1.p;
          const curLeft = transitionFromRect.left + (liftedLeft - transitionFromRect.left) * p;
          const curTop = transitionFromRect.top + (liftedTop - transitionFromRect.top) * p;
          const curW = transitionFromRect.width + (liftedWidth - transitionFromRect.width) * p;
          const curH = transitionFromRect.height + (liftedHeight - transitionFromRect.height) * p;
          flyEl.style.width = `${curW.toFixed(2)}px`;
          flyEl.style.height = `${curH.toFixed(2)}px`;
          flyEl.style.transform = `translate3d(${curLeft.toFixed(2)}px, ${curTop.toFixed(2)}px, 0)`;
        },
      });

      // STAGE 2: Strictly AFTER Stage 1 finishes -> glide leftward & scroll down to destination left slot
      tl.to(stage2, {
        p: 1,
        duration: 1.05,
        ease: "power3.inOut",
        onUpdate: () => {
          const p = stage2.p;
          window.scrollTo({
            top: startScrollY + (targetScrollY - startScrollY) * p,
            behavior: "instant" as ScrollBehavior,
          });
          const dest = slotContainerEl.getBoundingClientRect();
          if (dest.width <= 0 || dest.height <= 0) return;
          const curLeft = liftedLeft + (dest.left - liftedLeft) * p;
          const curTop = liftedTop + (dest.top - liftedTop) * p;
          const curW = liftedWidth + (dest.width - liftedWidth) * p;
          const curH = liftedHeight + (dest.height - liftedHeight) * p;
          flyEl.style.width = `${curW.toFixed(2)}px`;
          flyEl.style.height = `${curH.toFixed(2)}px`;
          flyEl.style.transform = `translate3d(${curLeft.toFixed(2)}px, ${curTop.toFixed(2)}px, 0)`;
        },
      });

      if (textEl) {
        tl.fromTo(
          textEl.children,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: "power3.out" },
          "-=0.45",
        );
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafStart);
      window.cancelAnimationFrame(rafSettle);
      activeTimelineRef.current?.kill();
      activeTimelineRef.current = null;
      // Restore hero wrapper & destination visibility cleanly if unmounted/aborted
      if (heroWrapEl) heroWrapEl.style.display = "";
      slotImgEl.style.opacity = "1";
    };
  }, [activeModel, categorySlug, portalReady, transitionFromRect]);

  // Reverse two-stage animation on exit:
  // Return Stage 1: Reverse horizontal movement back to runway X & scroll back to top.
  // Return Stage 2: Lower vertically downward onto exact original runway rect, then restore runway.
  const handleAnimatedExit = useCallback(() => {
    if (isReturningRef.current) return;
    const slotContainerEl = slotContainerRef.current;
    const slotImgEl = slotImgRef.current;
    const flyEl = flyImgRef.current;
    const textEl = showcaseTextRef.current;
    const gridEl = catalogueGridRef.current;

    const heroWrapEl = document.getElementById("showroom-hero-wrapper");

    if (!transitionFromRect || !slotContainerEl || !slotImgEl || !flyEl || !portalReady) {
      if (heroWrapEl) heroWrapEl.style.display = "";
      if (slotImgEl) slotImgEl.style.opacity = "1";
      window.scrollTo({ top: 0, behavior: "smooth" });
      onExit();
      return;
    }

    isReturningRef.current = true;
    activeTimelineRef.current?.kill();

    const currentScrollOffset = window.scrollY;
    const startRect = slotContainerEl.getBoundingClientRect();

    // Re-expand hero synchronously at scrollY = heroHeight + currentScrollOffset so destination has 0px jump before scrolling back up
    if (heroWrapEl && getComputedStyle(heroWrapEl).display === "none") {
      heroWrapEl.style.display = "";
      const restoredHeroHeight = heroWrapEl.getBoundingClientRect().height;
      window.scrollTo({
        top: restoredHeroHeight + currentScrollOffset,
        behavior: "instant" as ScrollBehavior,
      });
    }
    const liftDelta = Math.min(130, Math.max(85, transitionFromRect.top - 72));
    const liftedTop = transitionFromRect.top - liftDelta;
    const liftedScale = 1.05;
    const liftedWidth = transitionFromRect.width * liftedScale;
    const liftedHeight = transitionFromRect.height * liftedScale;
    const liftedLeft =
      transitionFromRect.left - (liftedWidth - transitionFromRect.width) / 2;

    setShowFlyLayer(true);
    flyEl.style.opacity = "1";
    flyEl.style.width = `${startRect.width}px`;
    flyEl.style.height = `${startRect.height}px`;
    flyEl.style.transform = `translate3d(${startRect.left}px, ${startRect.top}px, 0)`;

    // Wait 1 frame so flight twin is painted before hiding destination image
    window.requestAnimationFrame(() => {
      slotImgEl.style.opacity = "0";

      const startScrollY = window.scrollY;
      const rev1 = { p: 0 };
      const rev2 = { p: 0 };

      const tl = gsap.timeline({
        onComplete: () => {
          isReturningRef.current = false;
          flyEl.style.opacity = "0";
          setShowFlyLayer(false);
          onExit();
        },
      });
      activeTimelineRef.current = tl;

      if (textEl) {
        tl.to(textEl.children, { opacity: 0, y: 14, duration: 0.25, stagger: 0.03 }, 0);
      }
      if (gridEl) {
        tl.to(gridEl, { opacity: 0, duration: 0.25 }, 0);
      }

      // Return Stage 1: Horizontal reversal + scroll back to top
      tl.to(
        rev1,
        {
          p: 1,
          duration: 0.85,
          ease: "power3.inOut",
          onUpdate: () => {
            const p = rev1.p;
            window.scrollTo({
              top: startScrollY * (1 - p),
              behavior: "instant" as ScrollBehavior,
            });
            const curLeft = startRect.left + (liftedLeft - startRect.left) * p;
            const curTop = startRect.top + (liftedTop - startRect.top) * p;
            const curW = startRect.width + (liftedWidth - startRect.width) * p;
            const curH = startRect.height + (liftedHeight - startRect.height) * p;
            flyEl.style.width = `${curW.toFixed(2)}px`;
            flyEl.style.height = `${curH.toFixed(2)}px`;
            flyEl.style.transform = `translate3d(${curLeft.toFixed(2)}px, ${curTop.toFixed(2)}px, 0)`;
          },
        },
        0,
      );

      // Return Stage 2: Vertical downward landing onto exact runway position
      tl.to(rev2, {
        p: 1,
        duration: 0.55,
        ease: "power2.out",
        onUpdate: () => {
          const p = rev2.p;
          const curLeft = liftedLeft + (transitionFromRect.left - liftedLeft) * p;
          const curTop = liftedTop + (transitionFromRect.top - liftedTop) * p;
          const curW = liftedWidth + (transitionFromRect.width - liftedWidth) * p;
          const curH = liftedHeight + (transitionFromRect.height - liftedHeight) * p;
          flyEl.style.width = `${curW.toFixed(2)}px`;
          flyEl.style.height = `${curH.toFixed(2)}px`;
          flyEl.style.transform = `translate3d(${curLeft.toFixed(2)}px, ${curTop.toFixed(2)}px, 0)`;
        },
      });
    });
  }, [onExit, portalReady, transitionFromRect]);

  useEffect(() => {
    const onExitEvent = () => handleAnimatedExit();
    window.addEventListener("mayra:exit-category", onExitEvent);
    return () => window.removeEventListener("mayra:exit-category", onExitEvent);
  }, [handleAnimatedExit]);

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const c of p.colors ?? []) {
        if (c.trim()) set.add(c.trim());
      }
    }
    return [...set].sort();
  }, [products]);

  const availableFabrics = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.fabric?.trim()) set.add(p.fabric.trim());
    }
    return [...set].sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (selectedColor && !(p.colors ?? []).some((c) => c.toLowerCase() === selectedColor.toLowerCase())) {
        return false;
      }
      if (selectedFabric && (p.fabric ?? "").toLowerCase() !== selectedFabric.toLowerCase()) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePrice ?? a.basePrice;
      const priceB = b.salePrice ?? b.basePrice;
      if (sort === "price_asc") return priceA - priceB;
      if (sort === "price_desc") return priceB - priceA;
      if (sort === "newest") {
        return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
      }
      return (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0);
    });
  }, [products, selectedColor, selectedFabric, sort]);

  const hasFilters = Boolean(selectedColor || selectedFabric);

  const flyPortal =
    portalReady && activeModel && transitionFromRect
      ? createPortal(
          <img
            ref={flyImgRef}
            src={activeModel.image}
            alt=""
            aria-hidden="true"
            style={{
              opacity: 0,
              visibility: showFlyLayer ? "visible" : "hidden",
              pointerEvents: "none",
              position: "fixed",
              left: 0,
              top: 0,
              zIndex: 60,
              objectFit: "contain",
              objectPosition: "bottom",
              filter: "drop-shadow(0 14px 22px rgba(20,20,20,0.12))",
            }}
          />,
          document.body,
        )
      : null;

  return (
    <section
      ref={sectionRef}
      id="category-catalogue"
      aria-label={`${categoryLabel} Catalogue`}
      className="w-full pb-16 pt-20 sm:pt-24 lg:pb-20"
    >
      {flyPortal}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top-Left Back to Showroom Icon Bar */}
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={handleAnimatedExit}
            aria-label="Back to Showroom"
            className="group inline-flex items-center gap-2 rounded-full border border-[#EAE1D8] bg-[#FAF6F1] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#171412] shadow-sm transition hover:border-mayra-orange hover:bg-white hover:text-mayra-orange"
          >
            <ArrowLeft
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
              strokeWidth={1.85}
            />
            <span>Back to Showroom</span>
          </button>
        </div>

        {/* 1. CATEGORY SHOWCASE: LEFT Selected Model + RIGHT Dynamic Category Details */}
        {activeModel && (
          <div className="mb-12 grid items-center gap-8 border-b border-[#EAE1D8] pb-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div
                id="showcase-model-slot"
                className="relative mx-auto flex h-[360px] w-full max-w-sm items-end justify-center overflow-hidden rounded-2xl border border-[#EAE1D8] bg-[#FAF6F1] p-4 sm:h-[460px]"
              >
                <div
                  ref={slotContainerRef}
                  className="relative aspect-[2/3] h-full max-w-full"
                >
                  <img
                    ref={slotImgRef}
                    src={activeModel.image}
                    alt={activeModel.outfitName}
                    className="h-full w-full object-contain object-bottom"
                  />
                </div>
              </div>
            </div>

            <div ref={showcaseTextRef} className="lg:col-span-7 lg:pl-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mayra-orange">
                MAYRA ETHNIC COLLECTION
              </p>
              <h2 className="mt-2 border-b border-[#EAE1D8] pb-4 font-serif text-4xl font-semibold uppercase tracking-tight text-[#141414] sm:text-5xl lg:text-6xl">
                {categoryLabel}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-600">
                {activeModel.description}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    catalogueGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-mayra-orange px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-sm transition hover:bg-[#d94800]"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <Link
                  href={`/shop?category=${encodeURIComponent(categorySlug)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE1D8] px-4 py-2.5 text-xs font-semibold text-stone-700 transition hover:border-mayra-orange hover:text-mayra-orange"
                >
                  Open Full Page
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. NON-INTERACTIVE RUNWAY SECTION (Strictly between Category Showcase and Product Collection) */}
      <div
        aria-label="Showroom Runway Showcase"
        className="my-10 w-full overflow-hidden border-y border-[#EAE1D8] sm:my-14"
      >
        <ShowroomRunway
          models={SHOWROOM_MODELS}
          interactive={false}
          className="!h-[clamp(320px,54svh,490px)] sm:!h-[clamp(420px,66svh,610px)] lg:!h-[clamp(440px,74svh,700px)] bg-cover bg-center bg-no-repeat"
        >
          <img
            src="/hero-bg-royal.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-100"
          />
        </ShowroomRunway>
      </div>

      {/* 3. PRODUCT COLLECTION */}
      <div ref={catalogueGridRef} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
              {categoryLabel} Collection
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Explore All {categoryLabel}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {loading
                ? "Loading collection..."
                : `${filteredProducts.length} ${filteredProducts.length === 1 ? "Product" : "Products"} available`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/shop?category=${encodeURIComponent(categorySlug)}`}
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 transition hover:text-mayra-orange"
            >
              View in Shop
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
            </Link>
            <button
              type="button"
              onClick={handleAnimatedExit}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE1D8] bg-[#FAF6F1] px-3.5 py-2 text-xs font-semibold text-[#171412] transition hover:border-mayra-orange hover:text-mayra-orange"
            >
              <X className="h-3.5 w-3.5" />
              Back to Categories
            </button>
          </div>
        </div>

        {/* Filters & Sorting */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {availableColors.length > 0 && (
              <select
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                aria-label="Filter by colour"
                className="w-full rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-mayra-orange focus:outline-none sm:w-auto"
              >
                <option value="">All Colours</option>
                {availableColors.map((color) => (
                  <option key={color} value={color}>
                    {color}
                  </option>
                ))}
              </select>
            )}

            {availableFabrics.length > 0 && (
              <select
                value={selectedFabric}
                onChange={(e) => setSelectedFabric(e.target.value)}
                aria-label="Filter by fabric"
                className="w-full rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-mayra-orange focus:outline-none sm:w-auto"
              >
                <option value="">All Fabrics</option>
                {availableFabrics.map((fabric) => (
                  <option key={fabric} value={fabric}>
                    {fabric}
                  </option>
                ))}
              </select>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedColor("");
                  setSelectedFabric("");
                }}
                className="text-xs font-medium text-mayra-orange hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort products"
            className="w-full rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-mayra-orange focus:outline-none sm:w-auto"
          >
            <option value="popularity">Sort: Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>

        {/* Product Grid */}
        {loading && filteredProducts.length === 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#EAE1D8] bg-[#FAF6F1] p-10 text-center">
            <p className="font-serif text-xl text-[#171412]">
              No products match the selected filters in {categoryLabel}.
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedColor("");
                  setSelectedFabric("");
                }}
                className="mt-4 inline-flex rounded-full bg-mayra-orange px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#d94800]"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                href="/shop"
                className="mt-4 inline-flex rounded-full bg-mayra-orange px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#d94800]"
              >
                Browse Full Catalogue
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
