"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { clientApi } from "@/lib/clientApi";

interface OrderItem {
  name: string;
  variantSku: string;
  quantity: number;
  unitPrice: number;
}

interface OrderRecord {
  _id: string;
  orderNumber: string;
  total: number;
  currency: string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  items: OrderItem[];
}

export function OrdersClient() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!isSignedIn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const token = await getToken();
    const res = await clientApi<OrderRecord[]>("/orders", { token });
    if (res.ok && res.data) setOrders(res.data);
    else setError(res.error ?? "Failed to load orders.");
    setLoading(false);
  }, [getToken, isSignedIn]);

  useEffect(() => {
    if (isLoaded) void loadOrders();
  }, [isLoaded, loadOrders]);

  const cancelOrder = async (orderId: string) => {
    setError(null);
    const prevOrders = orders;
    setOrders((prev) =>
      prev.map((o) => (o._id === orderId ? { ...o, orderStatus: "cancelled" } : o)),
    );
    const token = await getToken();
    const res = await clientApi(`/orders/${orderId}/cancel`, { method: "POST", token });
    if (!res.ok) {
      setOrders(prevOrders);
      setError(res.error ?? "Could not cancel order.");
    }
  };

  if (loading) return <p className="mt-6 text-sm text-slate-500">Loading orders...</p>;
  if (!isSignedIn) return <p className="mt-6 text-sm text-slate-500">Please sign in to view your orders.</p>;

  return (
    <div className="mt-6 space-y-4">
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{error}</p>
      )}
      {orders.length === 0 ? (
        <p className="rounded-xl border border-slate-200/70 p-6 text-sm text-slate-500">No orders placed yet.</p>
      ) : (
        orders.map((order) => (
          <div key={order._id} className="rounded-xl border border-slate-200/70 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-semibold text-slate-900">{order.orderNumber}</p>
                <p className="break-words text-xs text-slate-500">
                  {new Date(order.createdAt).toLocaleDateString("en-IN")} · Order: {order.orderStatus} · Payment: {order.paymentStatus}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-slate-900">
                  {order.currency} {order.total.toLocaleString("en-IN")}
                </span>
                {["pending", "confirmed", "processing", "packed"].includes(order.orderStatus) &&
                  order.paymentStatus !== "captured" && (
                    <button
                      type="button"
                      onClick={() => cancelOrder(order._id)}
                      className="rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Cancel
                    </button>
                  )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
