"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import { ArrowUpRight, Check, Heart, ShoppingBag } from "lucide-react";
import { clientApi } from "@/lib/clientApi";
import type { Product } from "@/lib/types";

interface BestSellerCardProps {
  product: Product;
  rank: number;
}

export function BestSellerCard({ product, rank }: BestSellerCardProps) {
  const { isSignedIn, getToken } = useAuth();
  const { openSignIn } = useClerk();

  const [hovered, setHovered] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const effectivePrice = product.salePrice ?? product.basePrice;
  const hasDiscount =
    product.salePrice !== undefined &&
    product.salePrice > 0 &&
    product.salePrice < product.basePrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.basePrice - product.salePrice!) / product.basePrice) * 100)
    : 0;

  const images = useMemo(() => {
    const sorted = [...(product.images ?? [])].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
    );
    const primaryIdx = sorted.findIndex((img) => img.isPrimary);
    if (primaryIdx > 0) {
      const [primary] = sorted.splice(primaryIdx, 1);
      sorted.unshift(primary);
    }
    return sorted;
  }, [product.images]);

  const primaryImage = images[0];
  const secondaryImage = images[1];
  const inStock = product.stock > 0;
  const rankLabel = String(rank).padStart(2, "0");

  const handleAddToBag = async () => {
    if (!inStock || adding) return;
    if (!isSignedIn) {
      openSignIn();
      return;
    }
    try {
      setAdding(true);
      const token = await getToken();
      await clientApi("/cart/items", {
        method: "POST",
        token: token ?? undefined,
        body: { productId: product._id, quantity: 1 },
      });
      setAdded(true);
      window.dispatchEvent(new CustomEvent("mayra:cart-updated", { detail: { delta: 1 } }));
      window.setTimeout(() => setAdded(false), 1800);
    } catch {
      // Keep UI calm on transient errors
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (wishlistLoading) return;
    if (!isSignedIn) {
      openSignIn();
      return;
    }
    try {
      setWishlistLoading(true);
      const token = await getToken();
      if (wishlisted) {
        await clientApi(`/wishlist/${product._id}`, {
          method: "DELETE",
          token: token ?? undefined,
        });
        setWishlisted(false);
      } else {
        await clientApi("/wishlist", {
          method: "POST",
          token: token ?? undefined,
          body: { productId: product._id },
        });
        setWishlisted(true);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setWishlistLoading(false);
    }
  };

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF5500]/35 hover:shadow-[0_16px_40px_rgb(0,0,0,0.07)]"
    >
      {/* Image stage */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-50">
        <Link href={`/shop/${product.slug}`} className="block h-full w-full">
          {primaryImage ? (
            <>
              <Image
                src={primaryImage.url}
                alt={primaryImage.alt || product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={`object-cover object-top transition-all duration-500 ${
                  secondaryImage && hovered ? "scale-105 opacity-0" : "group-hover:scale-105 opacity-100"
                }`}
              />
              {secondaryImage && (
                <Image
                  src={secondaryImage.url}
                  alt={secondaryImage.alt || product.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className={`object-cover object-top transition-all duration-500 ${
                    hovered ? "scale-105 opacity-100" : "opacity-0"
                  }`}
                />
              )}
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
              No image
            </div>
          )}
        </Link>

        {/* Top-left rank + discount badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
          <span className="inline-flex items-center rounded-md border border-white/70 bg-slate-900/90 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white backdrop-blur-sm">
            NO. {rankLabel}
          </span>
          {hasDiscount && (
            <span className="inline-flex items-center rounded-md bg-[#FF5500] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white/95 text-slate-700 shadow-sm backdrop-blur-sm transition-colors hover:border-[#FF5500]/40 hover:text-[#FF5500]"
        >
          <Heart
            className={`h-4 w-4 ${wishlisted ? "fill-[#FF5500] text-[#FF5500]" : ""}`}
            strokeWidth={1.75}
          />
        </button>

        {/* Subtle bottom hover cue */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/45 via-slate-900/10 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium tracking-wide text-white">
            Quick View
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FF5500]">
            Best Seller
          </span>
          <span
            className={`text-[10px] font-medium ${
              inStock ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            {inStock ? "In Stock" : "Sold Out"}
          </span>
        </div>

        <Link
          href={`/shop/${product.slug}`}
          className="mt-1.5 line-clamp-2 font-serif text-[15px] font-medium leading-snug text-slate-900 transition-colors hover:text-[#FF5500] sm:text-base"
        >
          {product.name}
        </Link>

        {/* Price row */}
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-sm font-semibold tracking-tight text-slate-900 sm:text-[15px]">
            ₹{effectivePrice.toLocaleString("en-IN")}
          </span>
          {hasDiscount && (
            <span className="text-xs text-slate-400 line-through">
              ₹{product.basePrice.toLocaleString("en-IN")}
            </span>
          )}
        </div>

        {/* Dedicated action footer */}
        <div className="mt-auto pt-3.5">
          <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={handleAddToBag}
              disabled={!inStock || adding}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium tracking-wide transition-colors ${
                added
                  ? "bg-emerald-600 text-white"
                  : !inStock
                    ? "cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400"
                    : "bg-slate-900 text-white hover:bg-[#FF5500]"
              }`}
            >
              {added ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{adding ? "Adding..." : inStock ? "Add to Bag" : "Out of Stock"}</span>
                </>
              )}
            </button>
            <Link
              href={`/shop/${product.slug}`}
              aria-label={`View ${product.name}`}
              className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#FF5500]/40 hover:text-[#FF5500]"
            >
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
