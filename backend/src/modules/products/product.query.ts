import { z } from "zod";

export const productSortValues = ["featured", "newest", "price_asc", "price_desc", "popularity"] as const;
export type ProductSort = (typeof productSortValues)[number];

export const productQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().toLowerCase().max(80).optional(),
  collection: z.string().trim().toLowerCase().max(80).optional(),
  size: z.string().trim().max(24).optional(),
  color: z.string().trim().max(40).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  inStock: z.enum(["true", "false"]).optional(),
  featured: z.enum(["true", "false"]).optional(),
  sort: z.enum(productSortValues).default("featured"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type ProductQueryParams = z.infer<typeof productQuerySchema>;

export function buildProductFilter(params: ProductQueryParams, includeNonPublished = false): Record<string, unknown> {
  const filter: Record<string, unknown> = includeNonPublished ? {} : { status: "published" };

  if (params.category) filter.categorySlug = params.category;
  if (params.collection) filter.collectionSlugs = params.collection;
  if (params.size) filter.sizes = params.size;
  if (params.color) filter.colors = params.color;
  if (params.featured === "true") filter.featured = true;
  if (params.inStock === "true") filter.stock = { $gt: 0 };

  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    const priceRange: Record<string, number> = {};
    if (params.minPrice !== undefined) priceRange.$gte = params.minPrice;
    if (params.maxPrice !== undefined) priceRange.$lte = params.maxPrice;
    filter.basePrice = priceRange;
  }

  if (params.q) {
    const escaped = params.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { sku: regex }, { tags: regex }, { description: regex }];
  }

  return filter;
}

export function buildProductSort(sort: ProductSort): Record<string, 1 | -1> {
  switch (sort) {
    case "newest":
      return { publishedAt: -1, createdAt: -1 };
    case "price_asc":
      return { basePrice: 1, createdAt: -1 };
    case "price_desc":
      return { basePrice: -1, createdAt: -1 };
    case "popularity":
      return { popularity: -1, featured: -1, createdAt: -1 };
    case "featured":
    default:
      return { featured: -1, showroomOrder: 1, createdAt: -1 };
  }
}

export function computeDiscountPercent(basePrice: number, salePrice?: number): number {
  if (salePrice === undefined || salePrice <= 0 || salePrice >= basePrice || basePrice <= 0) return 0;
  return Math.round(((basePrice - salePrice) / basePrice) * 100);
}

export function isVariantAvailable(stock: number, reservedQuantity: number, isActive: boolean): boolean {
  return isActive && stock - reservedQuantity > 0;
}
