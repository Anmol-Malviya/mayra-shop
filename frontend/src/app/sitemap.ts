import type { MetadataRoute } from "next";
import { fetchProductsWithMeta } from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/shop",
    "/collections",
    "/about",
    "/contact",
    "/faq",
    "/journal",
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
  }));

  const productRoutes: MetadataRoute.Sitemap = [];
  const limit = 100;
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= 50) {
    const { items, meta } = await fetchProductsWithMeta({
      page: String(page),
      limit: String(limit),
    });
    for (const p of items) {
      if (!p.slug) continue;
      const updated = (p as { updatedAt?: string }).updatedAt;
      productRoutes.push({
        url: `${siteUrl}/shop/${encodeURIComponent(p.slug)}`,
        lastModified: updated ? new Date(updated) : new Date(),
      });
    }
    totalPages = meta.totalPages || 1;
    page += 1;
    if (items.length === 0) break;
  }

  return [...staticRoutes, ...productRoutes];
}
