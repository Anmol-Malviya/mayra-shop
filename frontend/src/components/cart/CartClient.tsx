"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { clientApi, getOrCreateGuestCartId } from "@/lib/clientApi";

interface PopulatedProduct {
  _id: string;
  name?: string;
  slug?: string;
  sizes?: string[];
  variants?: Array<{ sku?: string; size?: string; color?: string; stock?: number }>;
  images?: Array<{ url: string; alt?: string; isPrimary?: boolean }>;
  status?: string;
}

interface CartItem {
  _id: string;
  productId: string | PopulatedProduct;
  variantSku: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceSnapshot: number;
}

interface CartData {
  items: CartItem[];
  subtotal: number;
}

export function CartClient() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [cart, setCart] = useState<CartData>({ items: [], subtotal: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mergedOnceRef = useRef(false);

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = isSignedIn ? await getToken() : null;
    if (isSignedIn && !mergedOnceRef.current) {
      const guestSessionId = getOrCreateGuestCartId();
      if (guestSessionId) {
        const mergeRes = await clientApi("/cart/merge", {
          method: "POST",
          token,
          body: { guestSessionId },
        });
        if (mergeRes.ok) {
          mergedOnceRef.current = true;
        }
      }
    }
    const res = await clientApi<CartData>("/cart", { token });
    if (res.ok && res.data) {
      setCart({ items: res.data.items ?? [], subtotal: res.data.subtotal ?? 0 });
    } else {
      setError(res.error ?? "Failed to load cart.");
    }
    setLoading(false);
  }, [getToken, isSignedIn]);

  useEffect(() => {
    if (isLoaded) void loadCart();
  }, [isLoaded, loadCart]);

  const updateQty = async (itemId: string, quantity: number) => {
    if (quantity < 1 || busyId) return;
    setBusyId(itemId);
    setError(null);
    const prevCart = cart;
    setCart((prev) => {
      const items = prev.items.map((it) => (it._id === itemId ? { ...it, quantity } : it));
      const subtotal = items.reduce((sum, it) => sum + it.unitPriceSnapshot * it.quantity, 0);
      return { items, subtotal };
    });
    const token = isSignedIn ? await getToken() : null;
    const res = await clientApi<CartData>(`/cart/items/${itemId}`, {
      method: "PATCH",
      token,
      body: { quantity },
    });
    setBusyId(null);
    if (!res.ok) {
      setCart(prevCart);
      setError(res.error ?? "Could not update quantity.");
    }
  };

  const updateSize = async (itemId: string, size: string, quantity: number) => {
    if (!size || busyId) return;
    setBusyId(itemId);
    setError(null);
    const prevCart = cart;
    setCart((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it._id === itemId ? { ...it, size } : it)),
    }));
    const token = isSignedIn ? await getToken() : null;
    const res = await clientApi<CartData>(`/cart/items/${itemId}`, {
      method: "PATCH",
      token,
      body: { size, quantity },
    });
    setBusyId(null);
    if (res.ok && res.data?.items) {
      // Merge updated sku/size/price without unmounting or losing populated product details
      const updated = res.data.items.find((u) => u._id === itemId);
      if (updated) {
        setCart((prev) => {
          const items = prev.items.map((it) =>
            it._id === itemId
              ? {
                  ...it,
                  size: updated.size,
                  variantSku: updated.variantSku,
                  unitPriceSnapshot: updated.unitPriceSnapshot,
                }
              : it,
          );
          const subtotal = items.reduce((sum, it) => sum + it.unitPriceSnapshot * it.quantity, 0);
          return { items, subtotal };
        });
      }
    } else if (!res.ok) {
      setCart(prevCart);
      setError(res.error ?? "Could not update size.");
    }
  };

  const removeItem = async (itemId: string) => {
    if (busyId) return;
    setBusyId(itemId);
    setError(null);
    const prevCart = cart;
    setCart((prev) => {
      const items = prev.items.filter((it) => it._id !== itemId);
      const subtotal = items.reduce((sum, it) => sum + it.unitPriceSnapshot * it.quantity, 0);
      return { items, subtotal };
    });
    const token = isSignedIn ? await getToken() : null;
    const res = await clientApi(`/cart/items/${itemId}`, { method: "DELETE", token });
    setBusyId(null);
    if (!res.ok) {
      setCart(prevCart);
      setError(res.error ?? "Could not remove item.");
    }
  };

  if (loading) {
    return <p className="mt-8 text-sm text-slate-500">Loading cart...</p>;
  }

  const hasMissingSize = cart.items.some((item) => !item.size?.trim());

  return (
    <div className="mt-8">
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-6 text-center sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-mayra-orange-soft text-mayra-orange">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Your cart is empty</h2>
          <p className="mt-2 text-sm text-slate-500">Browse the catalogue to add garments to your cart.</p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-lg bg-mayra-orange px-5 py-2.5 text-sm font-medium text-white hover:bg-mayra-orange-deep"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.items.map((item) => {
              const populated =
                typeof item.productId === "object" && item.productId !== null ? item.productId : null;
              const img =
                populated?.images?.find((i) => i.isPrimary) ?? populated?.images?.[0] ?? null;
              const name = populated?.name ?? item.variantSku;
              const slug = populated?.slug;
              const unavailable = populated?.status && populated.status !== "published";

              return (
                <div
                  key={item._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_6px_22px_rgb(0,0,0,0.03)] transition hover:border-slate-300/80 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-4">
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50">
                      {img ? (
                        <img src={img.url} alt={img.alt || name} className="h-full w-full object-cover object-top" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-mayra-orange-soft/50 text-[10px] font-medium tracking-wider text-mayra-orange">
                          MAYRA
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      {slug ? (
                        <Link
                          href={`/shop/${slug}`}
                          className="block break-words text-sm font-semibold text-slate-900 transition hover:text-mayra-orange sm:text-[15px]"
                        >
                          {name}
                        </Link>
                      ) : (
                        <p className="break-words text-sm font-semibold text-slate-900 sm:text-[15px]">{name}</p>
                      )}
                      <p className="mt-0.5 break-all text-xs text-slate-500">
                        {[item.color, item.variantSku].filter(Boolean).join(" · ")}
                      </p>

                      {/* Size Radio Buttons */}
                      <div className="mt-2.5">
                        <span
                          className={`mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] ${
                            item.size?.trim() ? "text-slate-500" : "text-amber-700"
                          }`}
                        >
                          {item.size?.trim() ? "Size" : "Select Size *"}
                        </span>
                        <div
                          role="radiogroup"
                          aria-label={`Select size for ${name}`}
                          className="flex flex-wrap items-center gap-1.5"
                        >
                          {(() => {
                            const standardSizes = ["S", "M", "L", "XL", "XXL"];
                            const variantSizes = populated?.variants ?? [];
                            const availableSet =
                              variantSizes.length > 0
                                ? new Set(
                                    variantSizes
                                      .filter((v) => (v.stock ?? 0) > 0 && (!item.color || !v.color || v.color === item.color))
                                      .map((v) => v.size)
                                      .filter((s): s is string => Boolean(s)),
                                  )
                                : populated?.sizes?.length
                                  ? new Set(populated.sizes)
                                  : new Set(standardSizes);
                            const allSizes = Array.from(
                              new Set([
                                ...standardSizes,
                                ...(populated?.sizes ?? []),
                                ...variantSizes.map((v) => v.size).filter((s): s is string => Boolean(s)),
                                ...(item.size?.trim() ? [item.size] : []),
                              ]),
                            );

                            return allSizes.map((sizeOpt) => {
                              const isSelected = item.size === sizeOpt;
                              const isAvailable = availableSet.has(sizeOpt) || isSelected;
                              return (
                                <label
                                  key={sizeOpt}
                                  title={isAvailable ? `Size ${sizeOpt}` : `Size ${sizeOpt} unavailable`}
                                  className={`relative overflow-hidden rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                    !isAvailable
                                      ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300 line-through"
                                      : isSelected
                                        ? "cursor-pointer border-mayra-orange bg-mayra-orange text-white shadow-sm"
                                        : item.size?.trim()
                                          ? "cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-mayra-orange/60 hover:text-mayra-orange"
                                          : "cursor-pointer border-amber-300 bg-amber-50/70 text-slate-800 hover:border-mayra-orange"
                                  } ${busyId === item._id ? "pointer-events-none opacity-50" : ""}`}
                                >
                                  <input
                                    type="radio"
                                    name={`cart-size-${item._id}`}
                                    value={sizeOpt}
                                    checked={isSelected}
                                    disabled={!isAvailable || busyId === item._id}
                                    onChange={() => void updateSize(item._id, sizeOpt, item.quantity)}
                                    className="sr-only"
                                  />
                                  {sizeOpt}
                                  {!isAvailable && (
                                    <svg
                                      aria-hidden="true"
                                      viewBox="0 0 24 24"
                                      preserveAspectRatio="none"
                                      className="pointer-events-none absolute inset-0 h-full w-full text-slate-300"
                                    >
                                      <line x1="2" y1="22" x2="22" y2="2" stroke="currentColor" strokeWidth="1.75" />
                                    </svg>
                                  )}
                                </label>
                              );
                            });
                          })()}
                        </div>
                      </div>

                      {unavailable && (
                        <p className="mt-1.5 text-[11px] font-medium text-red-600">No longer available</p>
                      )}
                      <p className="mt-2.5 text-sm font-bold text-slate-900">
                        INR {item.unitPriceSnapshot.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-lg border border-slate-200">
                      <button
                        type="button"
                        disabled={busyId === item._id || item.quantity <= 1}
                        onClick={() => updateQty(item._id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2.5 py-1.5 text-slate-600 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={busyId === item._id}
                        onClick={() => updateQty(item._id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="px-2.5 py-1.5 text-slate-600 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === item._id}
                      onClick={() => removeItem(item._id)}
                      aria-label="Remove item"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:text-red-600 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="rounded-2xl border border-slate-200/70 bg-white p-4 sm:p-6 lg:col-span-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">
              Order Summary
            </h2>
            <div className="mt-4 flex justify-between text-sm text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900">
                INR {cart.subtotal.toLocaleString("en-IN")}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              GST, discounts, and shipping are calculated authoritatively on the server at checkout.
            </p>
            {hasMissingSize ? (
              <div className="mt-6 space-y-2">
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                  Please select a size for every item before proceeding to checkout.
                </p>
                <button
                  type="button"
                  disabled
                  className="block w-full cursor-not-allowed rounded-lg bg-slate-200 py-2.5 text-center text-sm font-medium text-slate-500"
                >
                  Select Size to Checkout
                </button>
              </div>
            ) : (
              <Link
                href="/checkout"
                className="mt-6 block w-full rounded-lg bg-mayra-orange py-2.5 text-center text-sm font-medium text-white hover:bg-mayra-orange-deep"
              >
                Proceed to Checkout
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
