import type { Category } from "@/lib/types";
import { SHOWROOM_MODELS } from "./showroomModels";

export interface HeroCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  representativeModelId: string;
  image: string;
  isDynamicExtra?: boolean;
}

const BASE_HERO_CATEGORIES: Omit<HeroCategoryItem, "image">[] = [
  {
    id: "cat-kurta",
    name: "Kurta",
    slug: "kurtas",
    description: "Handcrafted silk, cotton, and chanderi kurtas tailored for festive and ceremonial occasions.",
    representativeModelId: "look-05",
  },
  {
    id: "cat-shacket",
    name: "Shacket",
    slug: "shacket",
    description: "Structured ethnic shackets blending contemporary layering with artisanal Indian detailing.",
    representativeModelId: "look-07",
  },
  {
    id: "cat-kurta-jacket",
    name: "Kurta Jacket",
    slug: "kurta-jacket",
    description: "Coordinated kurta and jacket ensembles designed for effortless wedding and festive dressing.",
    representativeModelId: "look-02",
  },
  {
    id: "cat-kurta-dupatta",
    name: "Kurta Dupatta",
    slug: "kurta-dupatta",
    description: "Regal kurta sets paired with woven and embroidered dupattas for statement celebrations.",
    representativeModelId: "look-05",
  },
  {
    id: "cat-kurta-cord-set",
    name: "Kurta Cord Set",
    slug: "kurta-cord-set",
    description: "Modern tonal kurta co-ord sets crafted in breathable textured weaves.",
    representativeModelId: "look-05",
  },
  {
    id: "cat-open-jodhpuri",
    name: "Open Jodhpuri",
    slug: "open-jodhpuri",
    description: "Open-front Jodhpuri jackets with heritage embroidery and tailored silhouettes.",
    representativeModelId: "look-07",
  },
  {
    id: "cat-bandhgala",
    name: "Bandhgala",
    slug: "bandhgala",
    description: "Classic closed-neck Bandhgala suits finished with bespoke buttons and fine tailoring.",
    representativeModelId: "look-01",
  },
  {
    id: "cat-indo-western",
    name: "Indo Western",
    slug: "indo-western",
    description: "Architectural Indo-Western silhouettes fusing royal Indian craft with modern structure.",
    representativeModelId: "look-01",
  },
  {
    id: "cat-blazer",
    name: "Blazer",
    slug: "blazer",
    description: "Tailored ethnic and evening blazers with subtle zari, velvet, and jacquard accents.",
    representativeModelId: "look-03",
  },
  {
    id: "cat-tuxedo",
    name: "Tuxedo",
    slug: "tuxedo",
    description: "Sharp reception tuxedos with satin lapels and refined ceremonial proportions.",
    representativeModelId: "look-06",
  },
  {
    id: "cat-half-jacket",
    name: "Half Jacket",
    slug: "half-jacket",
    description: "Versatile Nehru and Modi half jackets crafted to elevate kurtas and shirts.",
    representativeModelId: "look-04",
  },
  {
    id: "cat-shirts",
    name: "Shirts",
    slug: "shirts",
    description: "Stand-collar and classic tailored shirts in crisp cotton, linen, and silk blends.",
    representativeModelId: "look-02",
  },
  {
    id: "cat-pants",
    name: "Pants",
    slug: "pants",
    description: "Tailored trousers, churidars, and bootcut pants engineered for all-day comfort.",
    representativeModelId: "look-03",
  },
  {
    id: "cat-extra",
    name: "Extra Category",
    slug: "extra-category",
    description: "Dynamic seasonal showcase curated from the latest Mayra Ethnic collection.",
    representativeModelId: "look-06",
    isDynamicExtra: true,
  },
];

const MODEL_IMAGE_BY_ID = new Map(SHOWROOM_MODELS.map((m) => [m.id, m.image]));

/**
 * Resolves the 14 hero categories, enriching images from live API categories
 * and dynamically binding the 14th "Extra Category" slot to any extra/new
 * category returned by the backend when available.
 */
export function resolveHeroCategories(apiCategories: Category[] = []): HeroCategoryItem[] {
  const apiBySlug = new Map(apiCategories.map((c) => [c.slug.toLowerCase(), c]));
  const baseSlugs = new Set(BASE_HERO_CATEGORIES.filter((c) => !c.isDynamicExtra).map((c) => c.slug));
  const dynamicExtraFromApi = apiCategories.find(
    (c) => !baseSlugs.has(c.slug.toLowerCase()),
  );

  return BASE_HERO_CATEGORIES.map((cat) => {
    if (cat.isDynamicExtra && dynamicExtraFromApi) {
      return {
        ...cat,
        name: dynamicExtraFromApi.name,
        slug: dynamicExtraFromApi.slug,
        description: dynamicExtraFromApi.description || cat.description,
        image:
          dynamicExtraFromApi.imageUrl ||
          MODEL_IMAGE_BY_ID.get(cat.representativeModelId) ||
          SHOWROOM_MODELS[0].image,
      };
    }

    const matchedApi = apiBySlug.get(cat.slug.toLowerCase());
    return {
      ...cat,
      image:
        matchedApi?.imageUrl ||
        MODEL_IMAGE_BY_ID.get(cat.representativeModelId) ||
        SHOWROOM_MODELS[0].image,
    };
  });
}
