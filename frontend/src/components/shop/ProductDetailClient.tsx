"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/types";
import { clientApi } from "@/lib/clientApi";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: Product;
  related: Product[];
}

export function ProductDetailClient({ product, related }: ProductDetailClientProps) {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const images = product.images?.length ? product.images : [];
  const [activeImageIdx, setActiveImageIdx] = useState(0);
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

  const activeImage = images[activeImageIdx];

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
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-mayra-orange">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-mayra-orange">Shop</Link>
        <span>/</span>
        <span className="text-slate-900">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50">
            {activeImage ? (
              <img
                src={activeImage.url}
                alt={activeImage.alt || product.name}
                className="aspect-[4/5] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[4/5] w-full items-center justify-center bg-mayra-orange-soft/50 text-sm font-medium tracking-[0.3em] text-mayra-orange">
                MAYRA ETHNIC
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-lg border transition ${
                    idx === activeImageIdx ? "border-mayra-orange ring-1 ring-mayra-orange" : "border-slate-200"
                  }`}
                >
                  <img src={img.url} alt={img.alt || product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mayra-orange">
            {product.categorySlug}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-1 text-xs text-slate-500">SKU: {effectiveSku}</p>

          <div className="mt-5 flex items-baseline gap-3">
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

          <div className="mt-6 flex items-center gap-3">
            <div className="inline-flex items-center rounded-lg border border-slate-200">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-slate-600 hover:text-mayra-orange"
              >
                <Minus className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <span className="w-8 text-center text-sm font-medium">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, effectiveStock), q + 1))}
                className="px-3 py-2 text-slate-600 hover:text-mayra-orange"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="button"
              disabled={!isAvailable || cartLoading}
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
              {cartLoading ? "Adding..." : "Add to Cart"}
            </button>

            <button
              type="button"
              disabled={wishlistLoading}
              aria-label="Toggle wishlist"
              onClick={handleToggleWishlist}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border transition disabled:opacity-40 ${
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
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
