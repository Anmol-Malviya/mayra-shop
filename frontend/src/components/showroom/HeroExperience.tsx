"use client";

import { useMemo } from "react";
import type { Category } from "@/lib/types";
import {
  ShowroomRunway,
  type CategorySelectionPayload,
} from "@/components/showroom/ShowroomRunway";
import { HeroCategoryStrip } from "@/components/showroom/HeroCategoryStrip";
import { SHOWROOM_MODELS } from "@/data/showroomModels";
import { resolveHeroCategories } from "@/data/heroCategories";

export interface CategoryOverviewStats {
  totalProducts: number;
  colors: string[];
  fabrics: string[];
}

interface HeroExperienceProps {
  categories?: Category[];
  selectedCategory?: CategorySelectionPayload | null;
  categoryOverview?: CategoryOverviewStats | null;
  onCategorySelect?: (category: CategorySelectionPayload | null) => void;
}

export function HeroExperience({
  categories = [],
  selectedCategory = null,
  categoryOverview = null,
  onCategorySelect,
}: HeroExperienceProps) {
  const isLookFocused = Boolean(selectedCategory);
  const heroCategories = useMemo(
    () => resolveHeroCategories(categories),
    [categories],
  );

  return (
    <ShowroomRunway
      models={SHOWROOM_MODELS}
      selectedCategory={selectedCategory}
      categoryOverview={categoryOverview}
      onCategorySelect={onCategorySelect}
      className="bg-cover bg-center bg-no-repeat"
    >
      {/* Full-bleed royal ivory arch background */}
      <img
        src="/hero-bg-royal.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-100"
      />
      <div
        className={`pointer-events-none relative z-20 flex flex-col items-center justify-between gap-4 px-[5vw] pt-[7.5svh] text-center transition-all duration-500 ease-out sm:pt-[8svh] lg:flex-row lg:items-end lg:text-left ${
          isLookFocused ? "-translate-y-2 opacity-0" : "translate-y-0 opacity-100"
        }`}
        aria-hidden={isLookFocused}
      >
        <div className="flex flex-col items-center lg:items-start">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-mayra-orange sm:text-xs">
            Men&apos;s Ethnic Showroom
          </p>
          <h1
            className="mx-auto mt-3 w-[clamp(185px,48vw,255px)] sm:mt-4 lg:mx-0 lg:w-[clamp(180px,18vw,255px)]"
            style={{ animation: "textRise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both" }}
          >
            <span className="sr-only">MAYRA ETHNIC</span>
            <img
              src="/mayra-logo-dark.png"
              alt="MAYRA ETHNIC"
              className="block h-auto w-full object-contain object-center mix-blend-multiply lg:object-left"
            />
          </h1>
        </div>
      </div>

      {!isLookFocused && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30">
          <HeroCategoryStrip
            categories={heroCategories}
            selectedSlug={selectedCategory?.slug ?? null}
            onSelect={(cat) =>
              onCategorySelect?.({ slug: cat.slug, label: cat.name })
            }
          />
        </div>
      )}

      <style>{`
        @keyframes cardPopIn { from { opacity: 0; transform: translateY(28px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes textRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </ShowroomRunway>
  );
}
