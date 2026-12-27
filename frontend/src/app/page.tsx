import type { Metadata } from "next";
import { HomeNavbar } from "@/components/showroom/HomeNavbar";
import { HomeInteractiveShowroom } from "@/components/home/HomeInteractiveShowroom";
import { HomeCollections } from "@/components/home/HomeCollections";
import { NewArrivalsShowcase } from "@/components/home/NewArrivalsShowcase";
import { HomeProductSection } from "@/components/home/HomeProductSection";
import { HomePromotions } from "@/components/home/HomePromotions";
import { HomeBrandStory } from "@/components/home/HomeBrandStory";
import { HomeSupport } from "@/components/home/HomeSupport";
import { SiteFooter } from "@/components/home/SiteFooter";
import {
  fetchBanners,
  fetchCategories,
  fetchCollections,
  fetchContentPage,
  fetchNewArrivals,
  fetchProducts,
} from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "MAYRA ETHNIC — Premium Men's Ethnic Fashion & Showroom",
  description:
    "Explore MAYRA ETHNIC: an interactive men's ethnic fashion showroom and online store featuring kurtas, sherwanis, Nehru jackets, and Indo-Western attire.",
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const [categories, collections, newArrivals, popularProducts, allProducts, promoBanners, brandStoryPage] =
    await Promise.all([
      fetchCategories(),
      fetchCollections(),
      fetchNewArrivals(8),
      fetchProducts({ sort: "popularity", limit: "8" }),
      fetchProducts({ sort: "newest", limit: "24" }),
      fetchBanners("home_promo"),
      fetchContentPage("brand-story"),
    ]);

  // Show only products explicitly designated as best sellers (never fabricate rankings)
  const bestSellers = popularProducts.filter((p) => p.isBestseller === true);

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "MAYRA ETHNIC",
    url: siteUrl,
    logo: `${siteUrl}/brand/mayra-logo.png`,
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MAYRA ETHNIC",
    url: siteUrl,
  };

  const itemListJsonLd =
    newArrivals.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "New Arrivals",
          itemListElement: newArrivals.map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${siteUrl}/shop/${product.slug}`,
            name: product.name,
          })),
        }
      : null;

  return (
    <main className="min-h-screen w-full overflow-x-clip bg-white text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      {itemListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}

      {/* Section 1 — Preserved Orange Morphing Header / Navigation */}
      <HomeNavbar />

      {/* Section 2 & 3 — Interactive Runway Hero + Dynamic Category Catalogue / Featured Categories */}
      <HomeInteractiveShowroom categories={categories} initialProducts={popularProducts} />

      {/* Section 4 — Featured Collections */}
      <HomeCollections collections={collections} />

      {/* Section 5 — Most Trending Dresses */}
      <NewArrivalsShowcase products={popularProducts} />

      {/* Section 6 — Best Sellers */}
      <HomeProductSection
        id="best-sellers"
        eyebrow="Customer Favorites"
        title="Best Sellers"
        products={bestSellers}
        ctaLabel="Explore Catalogue"
        ctaHref="/shop?sort=popularity"
        emptyMessage="No best sellers are currently designated in the catalogue."
        tone="white"
      />

      {/* Section 6b — All Products */}
      <HomeProductSection
        id="all-products"
        eyebrow="Full Catalogue"
        title="All Products"
        products={allProducts}
        ctaLabel="View All in Shop"
        ctaHref="/shop"
        emptyMessage="No published products are available right now."
        tone="cream"
      />

      {/* Section 7 — CMS Promotions / Offer Banners (auto-hidden when none active) */}
      <HomePromotions banners={promoBanners} />

      {/* Section 8 — Editorial / MAYRA Brand Story */}
      <HomeBrandStory page={brandStoryPage} />

      {/* Section 9 — Customer Support */}
      <HomeSupport />

      {/* Section 10 — Complete Footer */}
      <SiteFooter categories={categories} />
    </main>
  );
}
