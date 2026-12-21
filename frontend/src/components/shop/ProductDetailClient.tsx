"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Heart, Minus, Plus, ShoppingBag, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { clientApi } from "@/lib/clientApi";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: Product;
  related: Product[];
}

export function ProductDetailClient({ product, related }: ProductDetailClientProps) {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const sortedImages = [...(product.images ?? [])].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
  );
  const heroImage = sortedImages.find((img) => img.isPrimary) ?? sortedImages[0];
  const secondaryImages = heroImage
    ? sortedImages.filter((img) => img.url !== heroImage.url)
    : [];
  const [lightboxUrl, setLightboxUrl] = useState<{ url: string; alt: string } | null>(null);
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] ?? "");
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    (async () => {
      const token = await getToken();
      const res = await clientApi<{ productIds?: Array<string | { _id: string }> }>("/wishlist", { token });
      if (!active || !res.ok || !res.data?.productIds) return;
      const found = res.data.productIds.some((entry) =>
        typeof entry === "string" ? entry === product._id : entry?._id === product._id,
      );
      setWishlisted(found);
    })();
    return () => {
      active = false;
    };
  }, [getToken, isLoaded, isSignedIn, product._id]);

  const hasVariants = (product.variants?.length ?? 0) > 0;
  const matchedVariant = hasVariants
    ? product.variants.find(
        (v) =>
          (!selectedSize || v.size === selectedSize) &&
          (!selectedColor || v.color === selectedColor),
      )
    : undefined;

  const effectiveSku = hasVariants ? (matchedVariant?.sku ?? "") : product.sku;
  const effectivePrice = matchedVariant?.priceOverride ?? product.salePrice ?? product.basePrice;
  const effectiveStock = hasVariants
    ? matchedVariant
      ? Math.max(0, matchedVariant.stock - (matchedVariant.reservedQuantity ?? 0))
      : 0
    : Math.max(0, product.stock - (product.reservedQuantity ?? 0));
  const isAvailable = hasVariants
    ? Boolean(matchedVariant && matchedVariant.isActive && effectiveStock > 0)
    : effectiveStock > 0;

  const hasDiscount =
    !matchedVariant?.priceOverride &&
    product.salePrice !== undefined &&
    product.salePrice > 0 &&
    product.salePrice < product.basePrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.basePrice - product.salePrice!) / product.basePrice) * 100)
    : 0;

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxUrl(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxUrl]);

  const handleAddToCart = async () => {
    if (!isAvailable || cartLoading) return;
    setCartLoading(true);
    setFeedback(null);
    const token = isSignedIn ? await getToken() : null;
    const res = await clientApi("/cart/items", {
      method: "POST",
      token,
      body: {
        productId: product._id,
        variantSku: effectiveSku,
        size: selectedSize,
        color: selectedColor,
        quantity,
      },
    });
    setCartLoading(false);
    if (res.ok) {
      setFeedback({ type: "ok", text: `Added ${quantity} × ${product.name} to cart.` });
    } else {
      setFeedback({ type: "err", text: res.error ?? "Failed to add item to cart." });
    }
  };

  const handleToggleWishlist = async () => {
    if (wishlistLoading) return;
    if (!isSignedIn) {
      setFeedback({ type: "err", text: "Please sign in to save items to your wishlist." });
      return;
    }
    setWishlistLoading(true);
    setFeedback(null);
    const token = await getToken();
    const res = wishlisted
      ? await clientApi(`/wishlist/items/${product._id}`, { method: "DELETE", token })
      : await clientApi("/wishlist/items", { method: "POST", token, body: { productId: product._id } });
    setWishlistLoading(false);
    if (res.ok) {
      setWishlisted(!wishlisted);
      setFeedback({
        type: "ok",
        text: wishlisted ? "Removed from wishlist." : "Saved to wishlist.",
      });
    } else {
      setFeedback({ type: "err", text: res.error ?? "Wishlist update failed." });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <Link href="/" className="hover:text-mayra-orange">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-mayra-orange">Shop</Link>
        <span>/</span>
        <span className="min-w-0 break-words text-slate-900">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {heroImage ? (
            <button
              type="button"
              onClick={() => setLightboxUrl({ url: heroImage.url, alt: heroImage.alt || product.name })}
              aria-label={`Zoom ${heroImage.alt || product.name}`}
              className="group block w-full overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
            >
              <img
                src={heroImage.url}
                alt={heroImage.alt || product.name}
                className="aspect-[2/3] w-full object-cover object-top transition duration-500 ease-out group-hover:scale-[1.02]"
              />
            </button>
          ) : (
            <div className="flex aspect-[2/3] w-full items-center justify-center rounded-2xl border border-slate-200/70 bg-mayra-orange-soft/50 text-sm font-medium tracking-[0.3em] text-mayra-orange">
              MAYRA ETHNIC
            </div>
          )}

          {secondaryImages.length > 0 && (
            <div
              className={`grid gap-4 ${
                secondaryImages.length === 1 ? "grid-cols-1" : "grid-cols-2"
              }`}
            >
              {secondaryImages.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setLightboxUrl({ url: img.url, alt: img.alt || product.name })}
                  aria-label={`Zoom ${img.alt || `${product.name} view ${idx + 2}`}`}
                  className="group block w-full overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mayra-orange"
                >
                  <img
                    src={img.url}
                    alt={img.alt || `${product.name} view ${idx + 2}`}
                    loading="lazy"
                    className="aspect-[2/3] w-full object-cover object-top transition duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
            {product.categorySlug}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-1 text-xs text-slate-500">SKU: {effectiveSku}</p>

          <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl font-semibold text-slate-900">
              {product.currency} {effectivePrice.toLocaleString("en-IN")}
            </span>
            {hasDiscount && (
              <>
                <span className="text-sm text-slate-400 line-through">
                  {product.currency} {product.basePrice.toLocaleString("en-IN")}
                </span>
                <span className="rounded-md bg-mayra-orange-soft px-2 py-0.5 text-xs font-semibold text-mayra-orange">
                  {discountPercent}% OFF
                </span>
              </>
            )}
          </div>

          <p className={`mt-3 text-xs font-medium ${isAvailable ? "text-emerald-700" : "text-red-600"}`}>
            {isAvailable ? `In stock (${effectiveStock} available)` : "Currently unavailable"}
          </p>

          <p className="mt-5 text-sm leading-6 text-slate-600">{product.description}</p>

          {product.sizes?.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">Size</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`rounded-lg border px-4 py-2 text-xs font-medium transition ${
                      selectedSize === size
                        ? "border-mayra-orange bg-mayra-orange text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-mayra-orange/50"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.colors?.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">Color</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                      selectedColor === color
                        ? "border-mayra-orange bg-mayra-orange-soft text-mayra-orange"
                        : "border-slate-200 bg-white text-slate-700 hover:border-mayra-orange/50"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3 sm:flex-nowrap">
            <div className="inline-flex h-11 shrink-0 items-center rounded-lg border border-slate-200">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-full items-center justify-center px-3 text-slate-600 hover:text-mayra-orange"
              >
                <Minus className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <span className="w-8 text-center text-sm font-medium">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, effectiveStock), q + 1))}
                className="flex h-full items-center justify-center px-3 text-slate-600 hover:text-mayra-orange"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="button"
              disabled={!isAvailable || cartLoading}
              onClick={handleAddToCart}
              className="flex h-11 min-w-[140px] flex-1 items-center justify-center gap-2 rounded-lg bg-mayra-orange px-5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {cartLoading ? "Adding..." : "Add to Cart"}
            </button>

            <button
              type="button"
              disabled={wishlistLoading}
              aria-label="Toggle wishlist"
              onClick={handleToggleWishlist}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition disabled:opacity-40 ${
                wishlisted
                  ? "border-mayra-orange bg-mayra-orange-soft text-mayra-orange"
                  : "border-slate-200 text-slate-600 hover:border-mayra-orange/50"
              }`}
            >
              <Heart className="h-4 w-4" strokeWidth={1.75} fill={wishlisted ? "currentColor" : "none"} />
            </button>
          </div>

          {feedback && (
            <p
              className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs ${
                feedback.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {feedback.text}
            </p>
          )}

          {(product.fabric || product.careInstructions || (product.highlights?.length ?? 0) > 0) && (
            <div className="mt-8 space-y-4 border-t border-slate-200/80 pt-6 text-sm text-slate-600">
              {product.fabric && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Fabric</h2>
                  <p className="mt-1">{product.fabric}</p>
                </div>
              )}
              {product.careInstructions && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Care Instructions</h2>
                  <p className="mt-1">{product.careInstructions}</p>
                </div>
              )}
              {product.highlights && product.highlights.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Highlights</h2>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {product.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16 border-t border-slate-200/80 pt-10">
          <h2 className="text-xl font-semibold text-slate-900">Related Garments</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxUrl.alt}
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close image preview"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:right-5 sm:top-5"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <img
            src={lightboxUrl.url}
            alt={lightboxUrl.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90svh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
