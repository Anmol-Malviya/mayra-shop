"use client";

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
  return (
    <div
      className="pointer-events-auto relative z-30 w-full px-3 pb-3 sm:px-[5vw] sm:pb-4"
      aria-label="Hero fashion categories"
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
    </div>
  );
}
