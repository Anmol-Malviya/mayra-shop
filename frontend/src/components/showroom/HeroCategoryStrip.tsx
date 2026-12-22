"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroCategoryItem } from "@/data/heroCategories";

interface HeroCategoryStripProps {
  categories: HeroCategoryItem[];
  selectedSlug?: string | null;
  onSelect: (category: HeroCategoryItem) => void;
}

export function HeroCategoryStrip({
  categories,
  selectedSlug = null,
  onSelect,
}: HeroCategoryStripProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollBounds = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollBounds();
    const el = scrollerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => updateScrollBounds());
    ro.observe(el);
    return () => ro.disconnect();
  }, [categories.length, updateScrollBounds]);

  const scrollByAmount = useCallback((delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  }, []);

  return (
    <div
      className="pointer-events-auto relative z-30 w-full px-3 pb-5 sm:px-[5vw] sm:pb-7"
      aria-label="Hero fashion categories"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => scrollByAmount(-260)}
          disabled={!canScrollLeft}
          aria-label="Scroll categories left"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#EAE1D8] bg-[#FFF8F2]/95 text-[#171412] shadow-sm backdrop-blur-sm transition ${
            canScrollLeft
              ? "hover:border-mayra-orange hover:bg-white hover:text-mayra-orange"
              : "cursor-default opacity-40"
          }`}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} />
        </button>

        <div
          ref={scrollerRef}
          onScroll={updateScrollBounds}
          className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {categories.map((cat) => {
            const isActive =
              selectedSlug?.toLowerCase() === cat.slug.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelect(cat)}
                className={`group flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1.5 text-left transition-all duration-200 ${
                  isActive
                    ? "border-mayra-orange bg-mayra-orange text-white shadow-sm"
                    : "border-[#EAE1D8] bg-[#FFF8F2]/90 text-[#171412] backdrop-blur-sm hover:border-mayra-orange/60 hover:bg-white"
                }`}
              >
                <span className="h-6 w-6 shrink-0 overflow-hidden rounded-full bg-[#F5EBE1]">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover object-top"
                    loading="lazy"
                  />
                </span>
                <span className="whitespace-nowrap text-[11px] font-semibold tracking-wide sm:text-xs">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollByAmount(260)}
          disabled={!canScrollRight}
          aria-label="Scroll categories right"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#EAE1D8] bg-[#FFF8F2]/95 text-[#171412] shadow-sm backdrop-blur-sm transition ${
            canScrollRight
              ? "hover:border-mayra-orange hover:bg-white hover:text-mayra-orange"
              : "cursor-default opacity-40"
          }`}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
