"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Category, Product } from "@/lib/types";
import { clientApi } from "@/lib/clientApi";
import { HeroExperience } from "@/components/showroom/HeroExperience";
import type { CategorySelectionPayload } from "@/components/showroom/ShowroomRunway";
import { SHOWROOM_MODELS } from "@/data/showroomModels";
import { HomeCategories } from "./HomeCategories";
import { CategoryProductSection } from "./CategoryProductSection";

interface HomeInteractiveShowroomProps {
  categories: Category[];
  initialProducts: Product[];
}

export function HomeInteractiveShowroom({
  categories,
  initialProducts,
}: HomeInteractiveShowroomProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<CategorySelectionPayload | null>(null);
  const [categoryProducts, setCategoryProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const handleCategorySelect = useCallback(
    (category: CategorySelectionPayload | null) => {
      if (category && !category.fromRect && typeof document !== "undefined") {
        const matchedModel =
          SHOWROOM_MODELS.find(
            (m) => m.categorySlug.toLowerCase() === category.slug.toLowerCase(),
          ) ?? SHOWROOM_MODELS[0];
        const imgEl = document.querySelector(
          `img[data-model-id="${matchedModel.id}"]`,
        ) as HTMLImageElement | null;
        const wrapEl = imgEl?.closest('[role="button"]') as HTMLElement | null;
        const wrapOpacity = wrapEl ? parseFloat(getComputedStyle(wrapEl).opacity) : 0;
        const rect = imgEl?.getBoundingClientRect();
        const isActuallyVisible =
          rect &&
          rect.width > 24 &&
          rect.height > 24 &&
          wrapOpacity > 0.35 &&
          rect.right > 0 &&
          rect.left < window.innerWidth &&
          rect.bottom > 0 &&
          rect.top < window.innerHeight;
        if (isActuallyVisible) {
          setSelectedCategory({
            ...category,
            modelId: category.modelId ?? matchedModel.id,
            fromRect: {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
            },
          });
          return;
        }
      }
      setSelectedCategory(category);
    },
    [],
  );

  useEffect(() => {
    if (!selectedCategory) {
      setCategoryProducts([]);
      setLoading(false);
      return;
    }

    let active = true;
    const preloaded = initialProducts.filter(
      (p) => p.categorySlug.toLowerCase() === selectedCategory.slug.toLowerCase(),
    );
    setCategoryProducts(preloaded);
    setLoading(true);

    (async () => {
      const res = await clientApi<Product[]>(
        `/products?category=${encodeURIComponent(selectedCategory.slug)}&limit=50`,
      );
      if (!active) return;
      if (res.ok && Array.isArray(res.data)) {
        setCategoryProducts(res.data);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [initialProducts, selectedCategory]);

  const categoryOverview = useMemo(() => {
    if (!selectedCategory) return null;
    const colors = new Set<string>();
    const fabrics = new Set<string>();
    for (const p of categoryProducts) {
      for (const c of p.colors ?? []) {
        if (c.trim()) colors.add(c.trim());
      }
      if (p.fabric?.trim()) fabrics.add(p.fabric.trim());
    }
    return {
      totalProducts: categoryProducts.length,
      colors: [...colors],
      fabrics: [...fabrics],
    };
  }, [categoryProducts, selectedCategory]);

  const activeModel = useMemo(() => {
    if (!selectedCategory) return null;
    if (selectedCategory.modelId) {
      const byId = SHOWROOM_MODELS.find((m) => m.id === selectedCategory.modelId);
      if (byId) return byId;
    }
    const slug = selectedCategory.slug.toLowerCase();
    return (
      SHOWROOM_MODELS.find((m) => m.categorySlug.toLowerCase() === slug) ??
      SHOWROOM_MODELS[0]
    );
  }, [selectedCategory]);

  return (
    <>
      <div id="showroom-hero-wrapper">
        <HeroExperience
          categories={categories}
          selectedCategory={selectedCategory}
          categoryOverview={categoryOverview}
          onCategorySelect={handleCategorySelect}
        />
      </div>

      {selectedCategory ? (
        <CategoryProductSection
          categorySlug={selectedCategory.slug}
          categoryLabel={selectedCategory.label}
          activeModel={activeModel}
          transitionFromRect={selectedCategory.fromRect ?? null}
          products={categoryProducts}
          loading={loading}
          onExit={() => setSelectedCategory(null)}
        />
      ) : (
        <HomeCategories categories={categories} />
      )}
    </>
  );
}
