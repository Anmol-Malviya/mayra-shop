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
      className="group relative flex flex-col overflow-hidden rounded-xl border border-[#FF5500]/20 bg-white shadow-[0_6px_22px_rgba(255,85,0,0.05)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF5500]/50 hover:shadow-[0_14px_34px_rgba(255,85,0,0.10)]"
    >
      {/* Image stage with subtle warm studio backdrop */}
      <div
        ref={imageStageRef}
        className="relative aspect-[4/4.5] w-full overflow-hidden border-b border-[#FF5500]/10 bg-[radial-gradient(ellipse_at_50%_20%,_#ffffff_0%,_#fff5ee_60%,_#fde6d7_100%)]"
      >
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

        {/* Subtle corner registration ticks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2 top-2 z-10 h-2.5 w-2.5 border-l border-t border-[#FF5500]/25 transition-colors duration-200 group-hover:border-[#FF5500]/70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 z-10 h-2.5 w-2.5 border-b border-r border-[#FF5500]/25 transition-colors duration-200 group-hover:border-[#FF5500]/70"
        />

        {/* Top-left minimal badge */}
        {product.isNewArrival && !hasDiscount && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-md border border-[#FF5500]/20 bg-white/95 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#FF5500] backdrop-blur-sm">
            New
          </span>
        )}
        {hasDiscount && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-md bg-[#FF5500] px-2 py-0.5 text-[9px] font-semibold tracking-wide text-white">
            -{discountPercent}%
          </span>
        )}

        {/* Top-right single minimal Wishlist action */}
        <button
          type="button"
          onClick={handleWishlist}
          disabled={wishlistLoading}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-lg border border-[#FF5500]/20 bg-white/95 text-slate-600 backdrop-blur-sm transition hover:border-[#FF5500] hover:text-[#FF5500]"
        >
          <Heart
            className={`h-3.5 w-3.5 ${wishlisted ? "fill-[#FF5500] text-[#FF5500]" : ""}`}
            strokeWidth={1.75}
          />
        </button>
      </div>

      {/* Minimal product info with microdetails */}
      <div className="relative flex flex-1 flex-col px-3.5 pb-3.5 pt-3">
        <span
          aria-hidden="true"
          className="absolute inset-x-3.5 top-0 h-[1.5px] scale-x-0 bg-gradient-to-r from-[#FF5500]/60 via-[#FF5500] to-[#FF5500]/60 transition-transform duration-300 group-hover:scale-x-100"
        />
        <Link href={`/shop/${product.slug}`} className="block flex-1">
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5500]/60 transition-colors group-hover:bg-[#FF5500]" />
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-[#FF5500]">
              {product.categorySlug?.replace(/-/g, " ")}
            </p>
          </div>

          <h3 className="mt-1 line-clamp-1 font-serif text-[14px] font-medium leading-snug text-slate-900 transition-colors group-hover:text-[#FF5500]">
            {product.name}
          </h3>

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#FF5500]/10 pt-2">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {product.currency} {effectivePrice.toLocaleString("en-IN")}
              </span>
              {hasDiscount && (
                <span className="text-[11px] text-slate-400 line-through">
                  {product.basePrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400 transition-colors group-hover:text-[#FF5500]">
              {product.sizes?.length ? `${product.sizes.length} sizes` : ""}
            </span>
          </div>
        </Link>

        {/* Clean White & Orange Add to Cart button */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock || adding}
          className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium tracking-wide transition-colors ${
            !inStock
              ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
              : added
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-[#FF5500]/30 bg-white text-[#FF5500] hover:border-[#FF5500] hover:bg-[#FF5500] hover:text-white"
          }`}
        >
          {added ? (
            <>
              <Check className="h-3.5 w-3.5" strokeWidth={2} />
              Added
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
              {!inStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
