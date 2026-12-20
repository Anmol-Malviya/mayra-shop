import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { fetchProductBySlug, fetchRelatedProducts } from "@/lib/api";
import { Navbar } from "@/components/showroom/Navbar";
import { ProductDetailClient } from "@/components/shop/ProductDetailClient";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: product.seo?.title ?? product.name,
    description: product.seo?.description ?? product.shortDescription ?? product.description.slice(0, 160),
    openGraph: {
      title: product.seo?.title ?? product.name,
      description: product.seo?.description ?? product.shortDescription ?? product.description.slice(0, 160),
      images: product.images?.[0]?.url ? [{ url: product.images[0].url }] : [],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) notFound();

  const related = await fetchRelatedProducts(product._id);
  const effectivePrice = product.salePrice ?? product.basePrice;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    brand: { "@type": "Brand", name: product.brand ?? "MAYRA ETHNIC" },
    image: product.images?.map((i) => i.url) ?? [],
    offers: {
      "@type": "Offer",
      priceCurrency: product.currency,
      price: effectivePrice,
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteUrl}/shop/${product.slug}`,
    },
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetailClient product={product} related={related} />
    </div>
  );
}
