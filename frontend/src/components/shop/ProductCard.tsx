"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import { Check, Crown, Heart, Share2, ShoppingBag } from "lucide-react";
import { clientApi } from "@/lib/clientApi";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isSignedIn, getToken } = useAuth();
  const { openSignIn } = useClerk();

  const [hovered, setHovered] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const imageStageRef = useRef<HTMLDivElement>(null);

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

  const inStock = product.stock > 0;

  // Auto-play image slideshow when hovering over a card with multiple images
  useEffect(() => {
    if (!hovered || images.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % images.length);
    }, 1100);
    return () => window.clearInterval(timer);
  }, [hovered, images.length]);

  const handleMouseEnter = () => setHovered(true);
  const handleMouseLeave = () => {
    setHovered(false);
    setActiveIndex(0);
  };

  const flyImageToCart = () => {
    const stageEl = imageStageRef.current;
    const cartEl = document.getElementById("mayra-navbar-cart");
    const currentImageUrl = images[activeIndex]?.url;
    if (!stageEl || !cartEl || !currentImageUrl) {
      window.dispatchEvent(new CustomEvent("mayra:cart-updated", { detail: { delta: 1 } }));
      return;
    }

    const startRect = stageEl.getBoundingClientRect();
    const endRect = cartEl.getBoundingClientRect();

    const flyEl = document.createElement("img");
    flyEl.src = currentImageUrl;
    flyEl.alt = "";
    flyEl.style.position = "fixed";
    flyEl.style.left = `${startRect.left}px`;
    flyEl.style.top = `${startRect.top}px`;
    flyEl.style.width = `${startRect.width}px`;
    flyEl.style.height = `${startRect.height}px`;
    flyEl.style.objectFit = "cover";
    flyEl.style.objectPosition = "top";
    flyEl.style.borderRadius = "14px";
    flyEl.style.zIndex = "9999";
    flyEl.style.pointerEvents = "none";
    flyEl.style.boxShadow = "0 18px 42px rgba(0, 0, 0, 0.22)";
    document.body.appendChild(flyEl);

    const endCenterX = endRect.left + endRect.width / 2;
    const endCenterY = endRect.top + endRect.height / 2;
    const startCenterX = startRect.left + startRect.width / 2;
    const startCenterY = startRect.top + startRect.height / 2;
    const dx = endCenterX - startCenterX;
    const dy = endCenterY - startCenterY;

    const anim = flyEl.animate(
      [
        {
          transform: "perspective(900px) translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1, 1)",
          opacity: 1,
          borderRadius: "14px",
          boxShadow: "0 14px 30px rgba(0, 0, 0, 0.16)",
        },
        {
          transform: "perspective(900px) translate3d(0, -18px, 0) rotateX(38deg) rotateY(0deg) rotateZ(0deg) scale(0.88, 0.56)",
          opacity: 1,
          borderRadius: "16px",
          boxShadow: "0 24px 48px rgba(0, 0, 0, 0.28)",
          offset: 0.24,
        },
        {
          transform: `perspective(900px) translate3d(${dx * 0.18}px, -34px, 0) rotateX(22deg) rotateY(-28deg) rotateZ(-8deg) scale(0.44, 0.40)`,
          opacity: 0.96,
          borderRadius: "18px",
          boxShadow: "0 20px 40px rgba(251, 77, 0, 0.22)",
          offset: 0.48,
        },
        {
          transform: `perspective(900px) translate3d(${dx}px, ${dy}px, 0) rotateX(60deg) rotateY(18deg) rotateZ(14deg) scale(0.08, 0.08)`,
          opacity: 0.15,
          borderRadius: "9999px",
          boxShadow: "0 4px 12px rgba(251, 77, 0, 0.15)",
        },
      ],
      {
        duration: 920,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      },
    );

    anim.onfinish = () => {
      flyEl.remove();
      window.dispatchEvent(new CustomEvent("mayra:cart-updated", { detail: { delta: 1 } }));
    };
  };

  const handleAddToCart = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock || adding) return;

    setAdding(true);
    // Start visual fly animation immediately for snappy feedback
    flyImageToCart();

    const firstVariant = product.variants?.[0];
    const token = isSignedIn ? await getToken() : null;
    const res = await clientApi("/cart/items", {
      method: "POST",
      token,
      body: {
        productId: product._id,
        variantSku: firstVariant?.sku,
        size: firstVariant?.size ?? product.sizes?.[0],
        color: firstVariant?.color ?? product.colors?.[0],
        quantity: 1,
      },
    });
    setAdding(false);
    if (res.ok) {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    }
  };

  const handleWishlist = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (wishlistLoading) return;
    if (!isSignedIn) {
      openSignIn();
      return;
    }

    setWishlistLoading(true);
    const token = await getToken();
    const res = wishlisted
      ? await clientApi(`/wishlist/items/${product._id}`, {
          method: "DELETE",
          token,
        })
      : await clientApi("/wishlist/items", {
          method: "POST",
          token,
          body: { productId: product._id },
        });
    setWishlistLoading(false);
    if (res.ok) {
      setWishlisted((prev) => !prev);
    }
  };

  const handleShare = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/shop/${product.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      }
    } catch {
      // User cancelled share dialog
    }
  };

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#fb4d00]/30 bg-white shadow-[0_6px_22px_rgba(251,77,0,0.06)] transition duration-300 hover:-translate-y-0.5 hover:border-[#fb4d00]/65 hover:shadow-[0_14px_32px_rgba(251,77,0,0.12)]"
    >
      {/* Image stage with hover slideshow */}
      <div ref={imageStageRef} className="relative aspect-[4/4.5] w-full overflow-hidden bg-white">
        <Link
          href={`/shop/${product.slug}`}
          className="relative block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
        >
          {images.length > 0 ? (
            images.map((img, idx) => (
              <Image
                key={`${img.url}-${idx}`}
                src={img.url}
                alt={img.alt || product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={`object-cover object-top transition-opacity duration-500 ease-in-out ${
                  idx === activeIndex ? "opacity-100" : "opacity-0"
                }`}
              />
            ))
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-orange-50/50 text-xs font-medium tracking-widest text-mayra-orange">
              MAYRA
            </div>
          )}
        </Link>

        {/* Top-left badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-wrap items-center gap-1">
          {product.isNewArrival && (
            <span className="rounded-md border border-slate-200/80 bg-white/95 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-mayra-orange shadow-sm">
              New
            </span>
          )}
          {product.isBestseller && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-gradient-to-r from-[#ff7a18] to-[#f24c00] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-sm">
              <Crown className="h-2.5 w-2.5" strokeWidth={2.25} />
              Bestseller
            </span>
          )}
        </div>

        {/* Top-right discount badge */}
        {hasDiscount && (
          <span className="pointer-events-none absolute right-2.5 top-2.5 z-10 rounded-md bg-gradient-to-r from-[#ff7a18] to-[#f24c00] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
            -{discountPercent}%
          </span>
        )}

        {/* Right-side floating action buttons (Wishlist + Share) */}
        <div className="absolute right-2.5 top-11 z-10 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishlistLoading}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/80 bg-white/95 text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-mayra-orange/50 hover:text-mayra-orange"
          >
            <Heart
              className={`h-3.5 w-3.5 ${wishlisted ? "fill-mayra-orange text-mayra-orange" : ""}`}
              strokeWidth={1.85}
            />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share product"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/80 bg-white/95 text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-mayra-orange/50 hover:text-mayra-orange"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2.25} />
            ) : (
              <Share2 className="h-3.5 w-3.5" strokeWidth={1.85} />
            )}
          </button>
        </div>

        {/* Soft curved wave transition at bottom of image */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 36"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-6 w-full"
        >
          <path
            d="M0 12 Q200 44 400 12 L400 36 L0 36 Z"
            fill="#ffffff"
          />
          <path
            d="M0 6 Q200 40 400 6 L400 14 Q200 44 0 14 Z"
            fill="#ff9e5e"
            fillOpacity="0.22"
          />
        </svg>
      </div>

      {/* Slideshow indicator dots */}
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {images.slice(0, 5).map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`View image ${idx + 1}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setActiveIndex(idx);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex
                  ? "w-3.5 bg-mayra-orange"
                  : "w-1.5 bg-slate-200 hover:bg-slate-300"
              }`}
            />
          ))}
        </div>
      )}

      {/* Product info */}
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2">
        <Link href={`/shop/${product.slug}`} className="block flex-1">
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-3 w-[3px] shrink-0 rounded-sm bg-mayra-orange" />
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              {product.categorySlug}
            </p>
          </div>

          <h3 className="mt-1 line-clamp-1 text-sm font-bold text-slate-900 transition group-hover:text-mayra-orange">
            {product.name}
          </h3>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
              <span className="text-sm font-bold text-mayra-orange">
                {product.currency} {effectivePrice.toLocaleString("en-IN")}
              </span>
              {hasDiscount && (
                <span className="text-[11px] font-medium text-slate-400 line-through">
                  {product.basePrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                inStock
                  ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-400"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-emerald-500" : "bg-slate-400"}`}
              />
              {inStock ? "In Stock" : "Out"}
            </span>
          </div>
        </Link>

        {/* Full-width gradient Add to Cart button */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock || adding}
          className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition ${
            !inStock
              ? "cursor-not-allowed bg-slate-200 text-slate-500"
              : added
                ? "bg-emerald-600 shadow-sm"
                : "bg-gradient-to-r from-[#ff7a18] to-[#f24c00] shadow-[0_6px_16px_rgba(251,77,0,0.28)] hover:brightness-105 active:scale-[0.98]"
          }`}
        >
          {added ? (
            <>
              <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
              Added to Cart
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2} />
              {!inStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
