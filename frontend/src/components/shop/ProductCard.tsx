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
  const primaryImage = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];
  const inStock = product.stock > 0;

  return (
    <Link
      href={`/shop/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/70 bg-white transition hover:border-mayra-orange/40 hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)]"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-50">
        {primaryImage ? (
          <img
            src={primaryImage.url}
            alt={primaryImage.alt || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-mayra-orange-soft/50 text-xs font-medium tracking-widest text-mayra-orange">
            MAYRA
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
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

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-mayra-orange">
          {product.categorySlug}
        </p>
        <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-slate-900 group-hover:text-mayra-orange">
          {product.name}
        </h3>

        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {product.currency} {effectivePrice.toLocaleString("en-IN")}
            </span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">
                {product.basePrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>
          <span className={`text-[11px] font-medium ${inStock ? "text-emerald-700" : "text-slate-400"}`}>
            {inStock ? "In Stock" : "Out of Stock"}
          </span>
        </div>
      </div>
    </Link>
  );
}
