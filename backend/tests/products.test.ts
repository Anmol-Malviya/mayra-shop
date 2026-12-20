import { describe, expect, it } from "vitest";
import {
  buildProductFilter,
  buildProductSort,
  computeDiscountPercent,
  isVariantAvailable,
  productQuerySchema,
} from "../src/modules/products/product.query.js";

describe("Product query builder & filtering", () => {
  it("excludes unpublished products by default", () => {
    const parsed = productQuerySchema.parse({});
    const filter = buildProductFilter(parsed, false);
    expect(filter.status).toBe("published");
  });

  it("applies category, collection, price range, stock, and safe search regex", () => {
    const parsed = productQuerySchema.parse({
      category: "Kurtas",
      collection: "Festive",
      minPrice: "1500",
      maxPrice: "6000",
      inStock: "true",
      q: "silk.*",
      sort: "price_asc",
    });
    const filter = buildProductFilter(parsed, false);
    expect(filter.categorySlug).toBe("kurtas");
    expect(filter.collectionSlugs).toBe("festive");
    expect(filter.basePrice).toEqual({ $gte: 1500, $lte: 6000 });
    expect(filter.stock).toEqual({ $gt: 0 });
    expect(Array.isArray(filter.$or)).toBe(true);
    expect(buildProductSort(parsed.sort)).toEqual({ basePrice: 1, createdAt: -1 });
  });

  it("computes discount percentage accurately", () => {
    expect(computeDiscountPercent(4000, 3000)).toBe(25);
    expect(computeDiscountPercent(4000, 4000)).toBe(0);
    expect(computeDiscountPercent(4000, 5000)).toBe(0);
    expect(computeDiscountPercent(4000)).toBe(0);
  });

  it("checks variant availability using stock, reservedQuantity, and isActive", () => {
    expect(isVariantAvailable(5, 2, true)).toBe(true);
    expect(isVariantAvailable(2, 2, true)).toBe(false);
    expect(isVariantAvailable(5, 0, false)).toBe(false);
  });
});
