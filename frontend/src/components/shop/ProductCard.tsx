import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const effectivePrice = product.salePrice ?? product.basePrice;
  const hasDiscount =
    product.salePrice !== undefined && product.salePrice > 0 && product.salePrice < product.basePrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.basePrice - product.salePrice!) / product.basePrice) * 100)
    : 0;

  const sortedImages = [...(product.images ?? [])].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
  );
  const primaryImage = sortedImages.find((img) => img.isPrimary) ?? sortedImages[0];
  const alternateImage = sortedImages.find((img) => img.url !== primaryImage?.url);
  const inStock = product.stock > 0;

  return (
    <Link
      href={`/shop/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/70 bg-white transition duration-300 hover:-translate-y-0.5 hover:border-mayra-orange/40 hover:shadow-[0_12px_30px_rgb(0,0,0,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-50">
        {primaryImage ? (
          <>
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt || product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={`object-cover object-top transition duration-500 ease-out ${
                alternateImage
                  ? "group-hover:scale-105 group-hover:opacity-0"
                  : "group-hover:scale-105"
              }`}
            />
            {alternateImage && (
              <Image
                src={alternateImage.url}
                alt={alternateImage.alt || product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover object-top opacity-0 transition duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-mayra-orange-soft/50 text-xs font-medium tracking-widest text-mayra-orange">
            MAYRA
          </div>
        )}

        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
          {product.isNewArrival && (
            <span className="rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-900">
              New
            </span>
          )}
          {product.isBestseller && (
            <span className="rounded-md bg-mayra-orange px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              Bestseller
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              -{discountPercent}%
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-mayra-orange sm:text-[11px]">
          {product.categorySlug}
        </p>
        <h3 className="mt-1 line-clamp-2 text-xs font-semibold text-slate-900 transition group-hover:text-mayra-orange sm:line-clamp-1 sm:text-sm">
          {product.name}
        </h3>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2.5 sm:pt-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:gap-2">
            <span className="text-xs font-semibold text-slate-900 sm:text-sm">
              {product.currency} {effectivePrice.toLocaleString("en-IN")}
            </span>
            {hasDiscount && (
              <span className="text-[11px] text-slate-400 line-through sm:text-xs">
                {product.basePrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>
          <span className={`shrink-0 text-[10px] font-medium sm:text-[11px] ${inStock ? "text-emerald-700" : "text-slate-400"}`}>
            {inStock ? "In Stock" : "Out of Stock"}
          </span>
        </div>
      </div>
    </Link>
  );
}
