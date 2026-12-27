"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Leaf,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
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

  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e9d5c5]/80 bg-white shadow-[0_8px_28px_rgba(120,65,25,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF5500]/45 hover:shadow-[0_16px_36px_rgba(255,85,0,0.12)]"
    >
      {/* Image stage with Mughal scalloped arch SVG frame */}
      <div
        ref={imageStageRef}
        className="relative aspect-[4/3.6] w-full overflow-hidden bg-[#fdf7f2]"
      >
        {/* Subtle floral corner tint inside arch background */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 460"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[2] h-full w-full text-[#e7bfa0]"
        >
          {/* Mughal scalloped arch frame */}
          <path
            d="M0 0 H400 V460 H0 Z M36 460 V132 C36 92 66 78 90 66 C110 56 118 32 146 24 C172 16 184 12 200 6 C216 12 228 16 254 24 C282 32 290 56 310 66 C334 78 364 92 364 132 V460 Z"
            fill="currentColor"
            fillOpacity="0.14"
            fillRule="evenodd"
          />
          <path
            d="M36 460 V132 C36 92 66 78 90 66 C110 56 118 32 146 24 C172 16 184 12 200 6 C216 12 228 16 254 24 C282 32 290 56 310 66 C334 78 364 92 364 132 V460"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        </svg>

        {/* Minimal geometric diamond-lotus corner flourishes */}
        <svg
          aria-hidden="true"
          viewBox="0 0 36 36"
          className="pointer-events-none absolute bottom-3 left-2.5 z-10 h-7 w-7 text-[#e07a3f]/65 transition-colors duration-200 group-hover:text-[#e85d04]"
        >
          <path d="M4 32 V18 C4 12 8 8 14 8 H18" fill="none" stroke="currentColor" strokeWidth="1.15" />
          <path d="M4 32 L14 22 L10 18 L18 10" fill="none" stroke="currentColor" strokeWidth="0.85" opacity="0.7" />
          <path d="M10 26 L13 23 L16 26 L13 29 Z" fill="currentColor" opacity="0.6" />
          <circle cx="18" cy="8" r="1.4" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 36 36"
          className="pointer-events-none absolute bottom-3 right-2.5 z-10 h-7 w-7 -scale-x-100 text-[#e07a3f]/65 transition-colors duration-200 group-hover:text-[#e85d04]"
        >
          <path d="M4 32 V18 C4 12 8 8 14 8 H18" fill="none" stroke="currentColor" strokeWidth="1.15" />
          <path d="M4 32 L14 22 L10 18 L18 10" fill="none" stroke="currentColor" strokeWidth="0.85" opacity="0.7" />
          <path d="M10 26 L13 23 L16 26 L13 29 Z" fill="currentColor" opacity="0.6" />
          <circle cx="18" cy="8" r="1.4" fill="currentColor" />
        </svg>

        <Link
          href={`/shop/${product.slug}`}
          className="relative z-[1] block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
        >
          {images.length > 0 ? (
            images.map((img, idx) => (
              <Image
                key={`${img.url}-${idx}`}
                src={img.url}
                alt={img.alt || product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={`object-contain object-bottom p-2 pt-4 transition-opacity duration-500 ease-in-out ${
                  idx === activeIndex ? "opacity-100" : "opacity-0"
                }`}
              />
            ))
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#fdf7f2] text-xs font-medium tracking-widest text-[#FF5500]">
              MAYRA
            </div>
          )}
        </Link>

        {/* Top-left solid orange discount / New pill */}
        {hasDiscount ? (
          <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-[#e85d04] px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm">
            -{discountPercent}%
          </span>
        ) : product.isNewArrival ? (
          <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-[#e85d04] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
            New
          </span>
        ) : null}

        {/* Top-right circular white Wishlist button */}
        <button
          type="button"
          onClick={handleWishlist}
          disabled={wishlistLoading}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#efe2d8] bg-white/95 text-slate-700 shadow-[0_4px_12px_rgba(0,0,0,0.08)] backdrop-blur-sm transition hover:border-[#FF5500]/40 hover:text-[#FF5500]"
        >
          <Heart
            className={`h-4 w-4 ${wishlisted ? "fill-[#FF5500] text-[#FF5500]" : ""}`}
            strokeWidth={1.75}
          />
        </button>

        {/* Left & Right carousel arrows when multiple images exist */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="absolute left-2.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[#efe2d8] bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-[#FF5500]/40 hover:text-[#FF5500]"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="absolute right-2.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[#efe2d8] bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-[#FF5500]/40 hover:text-[#FF5500]"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </>
        )}

        {/* Curved bottom transition into white card info */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 28"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-6 w-full"
        >
          <path d="M0 28 Q200 -4 400 28 L400 28 L0 28 Z" fill="#ffffff" />
        </svg>
      </div>

      {/* Pagination dots */}
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 bg-white pt-1">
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
                  ? "w-2 bg-[#e85d04]"
                  : "w-1.5 bg-[#e8c6ad] hover:bg-[#e85d04]/60"
              }`}
            />
          ))}
        </div>
      )}

      {/* Card info area — compact, balanced spacing */}
      <div className="flex flex-1 flex-col bg-white px-3.5 pb-3 pt-2">
        <Link href={`/shop/${product.slug}`} className="flex flex-1 flex-col">
          {/* Category tag */}
          <div>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#f2d8c5] bg-[#fff4ea] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#c84d00]">
              <Shirt className="h-2.5 w-2.5" strokeWidth={2} />
              {product.categorySlug?.replace(/-/g, " ")}
            </span>
          </div>

          {/* Product Title — fixed min-height keeps all price rows aligned across grid */}
          <h3 className="mt-1.5 min-h-[2.45em] line-clamp-2 text-[14px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-[#e85d04]">
            {product.name}
          </h3>

          {/* Price + Sizes pill */}
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#f4e4d8] pt-2">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="text-[14px] font-bold text-[#e85d04]">
                {product.currency} {effectivePrice.toLocaleString("en-IN")}
              </span>
              {hasDiscount && (
                <span className="text-[11px] font-medium text-slate-400 line-through">
                  {product.basePrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>
            {product.sizes?.length ? (
              <span className="shrink-0 rounded-md border border-[#f2d2bc] bg-[#fff8f3] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[#c84d00]">
                {product.sizes.length} Sizes
              </span>
            ) : null}
          </div>
        </Link>

        {/* Cream 3-highlight feature strip */}
        <div className="mt-2.5 hidden items-center justify-between rounded-lg border border-[#f3e2d4]/70 bg-[#fcf4ed] px-2 py-1.5 text-[9.5px] font-medium text-slate-700 sm:flex">
          <span className="inline-flex items-center gap-1">
            <Leaf className="h-3 w-3 text-[#c84d00]" strokeWidth={1.75} />
            Premium
          </span>
          <span className="h-3 w-px bg-[#e7d0be]" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#c84d00]" strokeWidth={1.75} />
            Crafted
          </span>
          <span className="h-3 w-px bg-[#e7d0be]" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-[#c84d00]" strokeWidth={1.75} />
            Comfort Fit
          </span>
        </div>

        {/* Full-width orange Add to Cart button with floral corner SVGs */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock || adding}
          className={`relative mt-2.5 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all duration-200 ${
            !inStock
              ? "cursor-not-allowed bg-slate-200 text-slate-500"
              : added
                ? "bg-emerald-600 shadow-sm"
                : "bg-gradient-to-r from-[#d94f04] via-[#ea5c08] to-[#cf4b04] shadow-[0_8px_20px_rgba(232,93,4,0.28)] hover:brightness-105 active:scale-[0.99]"
          }`}
        >
          {inStock && !added && (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute left-3 h-1.5 w-1.5 rotate-45 border border-white/60" />
              <span aria-hidden="true" className="pointer-events-none absolute right-3 h-1.5 w-1.5 rotate-45 border border-white/60" />
            </>
          )}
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
