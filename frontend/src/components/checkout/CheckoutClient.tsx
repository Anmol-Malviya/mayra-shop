"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ShieldCheck } from "lucide-react";
import { clientApi } from "@/lib/clientApi";

interface CartItem {
  productId: string;
  variantSku: string;
  quantity: number;
  unitPriceSnapshot: number;
}

interface CartData {
  items: CartItem[];
  subtotal: number;
}

interface OrderResponse {
  _id: string;
  orderNumber: string;
  total: number;
  currency: string;
  paymentStatus: string;
}

export function CheckoutClient() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [cart, setCart] = useState<CartData>({ items: [], subtotal: 0 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [idempotencyKey] = useState(() => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    line1: "",
    city: "",
    state: "",
    pincode: "",
    couponCode: "",
  });

  useEffect(() => {
    if (!isLoaded) return;
    (async () => {
      const token = isSignedIn ? await getToken() : null;
      const res = await clientApi<CartData>("/cart", { token });
      if (res.ok && res.data) {
        setCart({ items: res.data.items ?? [], subtotal: res.data.subtotal ?? 0 });
      }
      setLoading(false);
    })();
  }, [getToken, isLoaded, isSignedIn]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cart.items.length === 0) return;
    if (!isSignedIn) {
      setError("Please sign in to place an order.");
      return;
    }

    setSubmitting(true);
    setError(null);
    const token = await getToken();
    const res = await clientApi<OrderResponse>("/orders", {
      method: "POST",
      token,
      headers: { "x-idempotency-key": idempotencyKey },
      body: {
        items: cart.items.map((i) => ({
          productId: i.productId,
          variantSku: i.variantSku,
          quantity: i.quantity,
        })),
        shippingAddress: {
          fullName: form.fullName,
          phone: form.phone,
          line1: form.line1,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          country: "IN",
        },
        couponCode: form.couponCode.trim() || undefined,
        paymentMethod: "razorpay",
        idempotencyKey,
      },
    });
    setSubmitting(false);

    if (!res.ok || !res.data) {
      setError(res.error ?? "Order creation failed.");
      return;
    }

    setOrder(res.data);

    // Attempt Razorpay order creation (returns 503 if keys are not configured yet)
    const rzpRes = await clientApi("/payments/create-order", {
      method: "POST",
      token,
      body: { orderId: res.data._id },
    });
    if (!rzpRes.ok) {
      setError(`Order ${res.data.orderNumber} created (payment pending): ${rzpRes.error}`);
    }
  };

  if (loading) return <p className="mt-8 text-sm text-slate-500">Loading checkout...</p>;

  if (order) {
    return (
      <div className="mt-8 rounded-2xl border border-slate-200/70 bg-white p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">Order Created</p>
        <h2 className="mt-1 text-2xl font-semibold text-slate-900">{order.orderNumber}</h2>
        <p className="mt-2 text-sm text-slate-600">
          Server-calculated total: <strong>{order.currency} {order.total.toLocaleString("en-IN")}</strong> · Payment status: <strong>{order.paymentStatus}</strong>
        </p>
        {error && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            {error}
          </p>
        )}
        <div className="mt-6 flex gap-3">
          <Link href="/account/orders" className="rounded-lg bg-mayra-orange px-4 py-2 text-sm font-medium text-white">
            View Orders
          </Link>
          <Link href="/shop" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-slate-200/70 p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">1. Delivery Address</h2>
        {error && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}
        <div className="mt-4 space-y-3 text-sm">
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          <input required placeholder="10-digit Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          <input required placeholder="Address Line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
            <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="6-digit PIN Code" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
            <input placeholder="Coupon Code (optional)" value={form.couponCode} onChange={(e) => setForm({ ...form, couponCode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/70 p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">2. Order &amp; Payment</h2>
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-mayra-orange-soft/60 p-3 text-xs text-slate-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mayra-orange" strokeWidth={1.75} />
          <span>Totals, GST, and discounts are calculated server-side via MongoDB transaction.</span>
        </div>
        <p className="mt-4 text-sm text-slate-700">
          Items in cart: <strong>{cart.items.length}</strong> · Subtotal: <strong>INR {cart.subtotal.toLocaleString("en-IN")}</strong>
        </p>
        <button
          type="submit"
          disabled={submitting || cart.items.length === 0}
          className="mt-6 w-full rounded-lg bg-mayra-orange py-2.5 text-sm font-medium text-white transition hover:bg-mayra-orange-deep disabled:opacity-40"
        >
          {submitting ? "Creating Order..." : "Create Order & Pay"}
        </button>
      </div>
    </form>
  );
}
