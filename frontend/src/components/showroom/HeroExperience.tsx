"use client";

import type { Category } from "@/lib/types";
import {
  ShowroomRunway,
  type CategorySelectionPayload,
} from "@/components/showroom/ShowroomRunway";
import { NoiseField } from "@/components/ui/noise-field";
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
      {/* Subtle animated white & orange NoiseField background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <NoiseField
          background="#FFFFFF"
          color="#E85D04"
          opacity={0.22}
          scale={1.05}
          speed={8}
          animated
          className="h-full w-full"
        />
      </div>

      <h1 className="sr-only">MAYRA ETHNIC — Men&apos;s Ethnic Showroom</h1>

      <style>{`
        @keyframes cardPopIn { from { opacity: 0; transform: translateY(28px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes textRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </ShowroomRunway>
  );
}
