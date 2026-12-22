"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Category, Product } from "@/lib/types";
import { clientApi } from "@/lib/clientApi";
import { HeroExperience } from "@/components/showroom/HeroExperience";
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
  const [selectedCategory, setSelectedCategory] = useState<{
    slug: string;
    label: string;
  } | null>(null);
  const [categoryProducts, setCategoryProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const handleCategorySelect = useCallback(
    (category: { slug: string; label: string } | null) => {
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

  return (
    <>
      <HeroExperience
        selectedCategory={selectedCategory}
        categoryOverview={categoryOverview}
        onCategorySelect={handleCategorySelect}
      />

      {selectedCategory ? (
        <CategoryProductSection
          categorySlug={selectedCategory.slug}
          categoryLabel={selectedCategory.label}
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
