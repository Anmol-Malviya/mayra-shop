"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { clientApi } from "@/lib/clientApi";
import type { Product } from "@/lib/types";

interface WishlistResponse {
  productIds: Product[];
}

export function WishlistClient() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWishlist = useCallback(async () => {
    if (!isSignedIn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const token = await getToken();
    const res = await clientApi<WishlistResponse>("/wishlist", { token });
    if (res.ok && res.data) {
      setProducts((res.data.productIds ?? []).filter((p): p is Product => Boolean(p && p._id)));
    } else {
      setError(res.error ?? "Failed to load wishlist.");
    }
    setLoading(false);
  }, [getToken, isSignedIn]);

  useEffect(() => {
    if (isLoaded) void loadWishlist();
  }, [isLoaded, loadWishlist]);

  const remove = async (productId: string) => {
    setError(null);
    const prevProducts = products;
    setProducts((prev) => prev.filter((p) => p._id !== productId));
    const token = await getToken();
    const res = await clientApi(`/wishlist/items/${productId}`, { method: "DELETE", token });
    if (!res.ok) {
      setProducts(prevProducts);
      setError(res.error ?? "Failed to remove item.");
    }
  };

  if (loading) return <p className="mt-6 text-sm text-slate-500">Loading wishlist...</p>;
  if (!isSignedIn) return <p className="mt-6 text-sm text-slate-500">Please sign in to view your wishlist.</p>;

  return (
    <div className="mt-6">
      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{error}</p>
      )}
      {products.length === 0 ? (
        <p className="rounded-xl border border-slate-200/70 p-6 text-sm text-slate-500">
          Your wishlist is empty.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p._id} className="rounded-xl border border-slate-200/70 p-4">
              <Link href={`/shop/${p.slug}`} className="text-sm font-semibold text-slate-900 hover:text-mayra-orange">
                {p.name}
              </Link>
              <p className="mt-1 text-xs text-slate-500">
                {p.currency} {(p.salePrice ?? p.basePrice).toLocaleString("en-IN")}
              </p>
              <button
                type="button"
                onClick={() => remove(p._id)}
                className="mt-3 text-xs font-medium text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
