"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { clientApi } from "@/lib/clientApi";

interface CartItem {
  _id: string;
  productId: string;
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

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = isSignedIn ? await getToken() : null;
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
    const token = isSignedIn ? await getToken() : null;
    const res = await clientApi<CartData>(`/cart/items/${itemId}`, {
      method: "PATCH",
      token,
      body: { quantity },
    });
    setBusyId(null);
    if (res.ok) await loadCart();
    else setError(res.error ?? "Could not update quantity.");
  };

  const removeItem = async (itemId: string) => {
    if (busyId) return;
    setBusyId(itemId);
    setError(null);
    const token = isSignedIn ? await getToken() : null;
    const res = await clientApi(`/cart/items/${itemId}`, { method: "DELETE", token });
    setBusyId(null);
    if (res.ok) await loadCart();
    else setError(res.error ?? "Could not remove item.");
  };

  if (loading) {
    return <p className="mt-8 text-sm text-slate-500">Loading cart...</p>;
  }

  return (
    <div className="mt-8">
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-12 text-center">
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
            {cart.items.map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-white p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.variantSku}</p>
                  <p className="text-xs text-slate-500">
                    {[item.size, item.color].filter(Boolean).join(" · ") || "Standard"}
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    INR {item.unitPriceSnapshot.toLocaleString("en-IN")}
                  </p>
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
            ))}
          </div>

          <aside className="rounded-2xl border border-slate-200/70 bg-white p-6 lg:col-span-4">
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
            <Link
              href="/checkout"
              className="mt-6 block w-full rounded-lg bg-mayra-orange py-2.5 text-center text-sm font-medium text-white hover:bg-mayra-orange-deep"
            >
              Proceed to Checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
