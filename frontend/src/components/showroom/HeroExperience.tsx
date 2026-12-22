"use client";

import type { Category } from "@/lib/types";
import {
  ShowroomRunway,
  type CategorySelectionPayload,
} from "@/components/showroom/ShowroomRunway";
import { SHOWROOM_MODELS } from "@/data/showroomModels";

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
  selectedCategory = null,
  categoryOverview = null,
  onCategorySelect,
}: HeroExperienceProps) {
  return (
    <ShowroomRunway
      models={SHOWROOM_MODELS}
      selectedCategory={selectedCategory}
      categoryOverview={categoryOverview}
      onCategorySelect={onCategorySelect}
      className="relative overflow-hidden bg-white"
    >
      {/* Showroom hero background image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <img
          src="/hero-showroom-bg.webp"
          alt=""
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        {/* Bottom white fade & soft blur */}
        <div
          className="absolute inset-x-0 bottom-0 h-32 backdrop-blur-md sm:h-44"
          style={{
            maskImage: "linear-gradient(to top, black 0%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to top, black 0%, transparent 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-white via-white/75 to-transparent sm:h-44" />
      </div>

      <h1 className="sr-only">MAYRA ETHNIC — Men&apos;s Ethnic Showroom</h1>

      <style>{`
        @keyframes cardPopIn { from { opacity: 0; transform: translateY(28px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes textRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </ShowroomRunway>
  );
}
