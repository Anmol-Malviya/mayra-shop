"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import { ShieldCheck } from "lucide-react";
import { clientApi } from "@/lib/clientApi";

interface CartItem {
  productId: string | { _id: string; name?: string };
  variantSku: string;
  quantity: number;
  unitPriceSnapshot: number;
}

function getCartProductId(productId: CartItem["productId"]): string {
  return typeof productId === "string" ? productId : productId._id;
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
  orderStatus: string;
  paymentStatus: string;
}

interface RazorpayOrderResponse {
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

interface RazorpayPaymentSuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
    };
  }
}

type PaymentUiState = "idle" | "creating" | "processing" | "verifying" | "success" | "failed" | "pending";

const SDK_LOAD_TIMEOUT_MS = 10_000;

function isValidOrderResponse(value: unknown): value is OrderResponse {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj._id === "string" &&
    obj._id.length > 0 &&
    typeof obj.orderNumber === "string" &&
    typeof obj.total === "number" &&
    Number.isFinite(obj.total) &&
    typeof obj.currency === "string" &&
    typeof obj.orderStatus === "string" &&
    typeof obj.paymentStatus === "string"
  );
}

function isValidRazorpayOrderResponse(value: unknown): value is RazorpayOrderResponse {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.orderId === "string" &&
    typeof obj.razorpayOrderId === "string" &&
    obj.razorpayOrderId.length > 0 &&
    typeof obj.amount === "number" &&
    Number.isInteger(obj.amount) &&
    obj.amount > 0 &&
    typeof obj.currency === "string" &&
    typeof obj.keyId === "string"
  );
}

function isValidVerifyResponse(
  value: unknown,
  expectedOrderId: string,
): value is { verified: true; order: OrderResponse } {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    obj.verified === true &&
    isValidOrderResponse(obj.order) &&
    obj.order._id === expectedOrderId
  );
}

function getSafeErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof DOMException && err.name === "AbortError") {
    return "Request timed out. Your order is preserved; please refresh status before retrying.";
  }
  if (err instanceof TypeError) {
    return "Network connection lost. Please check your internet connection and refresh order status.";
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(false), SDK_LOAD_TIMEOUT_MS);

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener("load", () => finish(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => finish(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => finish(Boolean(window.Razorpay));
    script.onerror = () => finish(false);
    document.body.appendChild(script);
  });
}

export function CheckoutClient() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const { openSignIn } = useClerk();
  const [cart, setCart] = useState<CartData>({ items: [], subtotal: 0 });
  const [loading, setLoading] = useState(true);
  const [paymentState, setPaymentState] = useState<PaymentUiState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  useEffect(() => {
    setIdempotencyKey(`chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
  }, []);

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
    let active = true;
    (async () => {
      try {
        const token = isSignedIn ? await getToken() : null;
        const res = await clientApi<CartData>("/cart", { token });
        if (active && res.ok && res.data) {
          setCart({ items: res.data.items ?? [], subtotal: res.data.subtotal ?? 0 });
        }
      } catch (err) {
        if (active) {
          setError(getSafeErrorMessage(err, "Unable to load your bag. Please refresh the page."));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [getToken, isLoaded, isSignedIn]);

  const refreshOrderStatus = useCallback(
    async (orderId: string) => {
      try {
        const token = await getToken();
        const refreshed = await clientApi<OrderResponse>(`/orders/${orderId}`, { token });
        if (!refreshed.ok || !isValidOrderResponse(refreshed.data)) {
          setPaymentState("pending");
          setError(
            refreshed.error ??
              "Unable to confirm the latest order status right now. Do not place a duplicate order; try refreshing again shortly.",
          );
          return;
        }
        setOrder(refreshed.data);
        if (refreshed.data.paymentStatus === "captured") {
          setPaymentState("success");
          setError(null);
        } else if (refreshed.data.paymentStatus === "failed") {
          setPaymentState("failed");
        } else {
          setPaymentState("pending");
        }
      } catch (err) {
        setPaymentState("pending");
        setError(
          getSafeErrorMessage(
            err,
            "Unable to refresh order status. If money was debited, wait a moment and click Refresh Status.",
          ),
        );
      }
    },
    [getToken],
  );

  const openRazorpayCheckout = useCallback(
    async (internalOrder: OrderResponse) => {
      setPaymentState("processing");
      setError(null);

      try {
        const sdkLoaded = await loadRazorpaySdk();
        if (!sdkLoaded || !window.Razorpay) {
          setPaymentState("pending");
          setError("Unable to load Razorpay Checkout SDK. Please check your connection and retry.");
          return;
        }

        const token = await getToken();
        const rzpRes = await clientApi<RazorpayOrderResponse>("/payments/create-order", {
          method: "POST",
          token,
          body: { orderId: internalOrder._id },
        });

        if (!rzpRes.ok || !isValidRazorpayOrderResponse(rzpRes.data)) {
          setPaymentState("pending");
          setError(
            `Order ${internalOrder.orderNumber} is saved and pending payment: ${rzpRes.error ?? "Invalid payment initialization response."}`,
          );
          return;
        }

        const rzpData = rzpRes.data;
        const key = rzpData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!key) {
          setPaymentState("pending");
          setError("Razorpay public key is not configured.");
          return;
        }

        const rzp = new window.Razorpay({
          key,
          amount: rzpData.amount,
          currency: rzpData.currency,
          order_id: rzpData.razorpayOrderId,
          name: "MAYRA ETHNIC",
          description: `Order ${internalOrder.orderNumber}`,
          prefill: {
            name: form.fullName || undefined,
            contact: form.phone || undefined,
          },
          theme: { color: "#E85D04" },
          modal: {
            ondismiss: () => {
              setPaymentState("pending");
              setError("Payment window closed before completion. You can retry payment anytime.");
            },
          },
          handler: async (response: RazorpayPaymentSuccess) => {
            setPaymentState("verifying");
            setError(null);
            try {
              if (
                !response?.razorpay_order_id ||
                !response?.razorpay_payment_id ||
                !response?.razorpay_signature
              ) {
                setPaymentState("pending");
                setError(
                  "Incomplete payment confirmation received. Please click Refresh Status before retrying.",
                );
                return;
              }

              const verifyToken = await getToken();
              const verifyRes = await clientApi<{ verified: boolean; order: OrderResponse }>(
                "/payments/verify",
                {
                  method: "POST",
                  token: verifyToken,
                  body: {
                    orderId: internalOrder._id,
                    razorpayOrderId: response.razorpay_order_id,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature,
                  },
                },
              );

              if (!verifyRes.ok || !isValidVerifyResponse(verifyRes.data, internalOrder._id)) {
                setPaymentState("pending");
                setError(
                  verifyRes.error ??
                    "Payment verification returned an unexpected response. If money was debited, click Refresh Status before retrying.",
                );
                return;
              }

              // Authoritatively refresh order state from backend instead of trusting frontend callback
              await refreshOrderStatus(internalOrder._id);
            } catch (err) {
              setPaymentState("pending");
              setError(
                getSafeErrorMessage(
                  err,
                  "Payment verification was interrupted. If money was debited, click Refresh Status before retrying.",
                ),
              );
            }
          },
        });

        rzp.on("payment.failed", (resp) => {
          setPaymentState("failed");
          setError(resp.error?.description ?? "Payment failed at the provider. Please retry.");
        });

        rzp.open();
      } catch (err) {
        setPaymentState("pending");
        setError(
          getSafeErrorMessage(
            err,
            `Order ${internalOrder.orderNumber} is preserved. Unable to launch payment right now; please retry.`,
          ),
        );
      }
    },
    [form.fullName, form.phone, getToken, refreshOrderStatus],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentState !== "idle" || cart.items.length === 0) return;
    if (!isSignedIn) {
      setError("Please sign in to place an order.");
      openSignIn();
      return;
    }

    setPaymentState("creating");
    setError(null);
    const activeIdempotencyKey =
      idempotencyKey || `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    if (!idempotencyKey) setIdempotencyKey(activeIdempotencyKey);
    let createdOrder: OrderResponse | null = null;
    try {
      const token = await getToken();
      const res = await clientApi<OrderResponse>("/orders", {
        method: "POST",
        token,
        headers: { "x-idempotency-key": activeIdempotencyKey },
        body: {
          items: cart.items.map((i) => ({
            productId: getCartProductId(i.productId),
            variantSku: i.variantSku,
            quantity: i.quantity,
          })),
          shippingAddress: {
            fullName: form.fullName.trim(),
            phone: form.phone
              .replace(/\D/g, "")
              .replace(/^91(?=\d{10}$)/, "")
              .replace(/^0(?=\d{10}$)/, ""),
            line1: form.line1.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
            country: "IN",
          },
          couponCode: form.couponCode.trim() || undefined,
          paymentMethod: "razorpay",
          idempotencyKey: activeIdempotencyKey,
        },
      });

      if (!res.ok || !isValidOrderResponse(res.data)) {
        setPaymentState("idle");
        setError(res.error ?? "Order creation failed. Please try again.");
        return;
      }

      createdOrder = res.data;
      setOrder(createdOrder);
    } catch (err) {
      setPaymentState("idle");
      setError(getSafeErrorMessage(err, "Order creation failed. Please check your connection and try again."));
      return;
    }

    await openRazorpayCheckout(createdOrder);
  };

  if (loading) return <p className="mt-8 text-sm text-slate-500">Loading checkout...</p>;

  if (order) {
    const isSuccess = paymentState === "success" || order.paymentStatus === "captured";
    const isFailed = paymentState === "failed";
    const isBusy = paymentState === "processing" || paymentState === "verifying";

    return (
      <div className="mt-8 rounded-2xl border border-slate-200/70 bg-white p-5 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mayra-orange">
          {isSuccess
            ? "Payment Confirmed"
            : isFailed
              ? "Payment Failed"
              : isBusy
                ? "Verifying Payment"
                : "Payment Pending"}
        </p>
        <h2 className="mt-1 break-all text-xl font-semibold text-slate-900 sm:text-2xl">{order.orderNumber}</h2>
        <p className="mt-2 text-sm text-slate-600">
          Server-calculated total:{" "}
          <strong>
            {order.currency} {order.total.toLocaleString("en-IN")}
          </strong>{" "}
          · Order status: <strong>{order.orderStatus}</strong> · Payment status:{" "}
          <strong>{order.paymentStatus}</strong>
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {!isSuccess && (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => openRazorpayCheckout(order)}
                className="rounded-lg bg-mayra-orange px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {isBusy ? "Processing..." : "Retry Payment"}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => refreshOrderStatus(order._id)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Refresh Status
              </button>
            </>
          )}
          <Link href="/account/orders" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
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
      <div className="min-w-0 rounded-2xl border border-slate-200/70 p-4 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">1. Delivery Address</h2>
        {error && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}
        <div className="mt-4 space-y-3 text-sm">
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          <input required placeholder="10-digit Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          <input required placeholder="Address Line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
            <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required placeholder="6-digit PIN Code" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
            <input placeholder="Coupon code" value={form.couponCode} onChange={(e) => setForm({ ...form, couponCode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-mayra-orange" />
          </div>
        </div>
      </div>

      <div className="min-w-0 rounded-2xl border border-slate-200/70 p-4 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900">2. Order Summary</h2>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          {cart.items.length === 0 ? (
            <p className="text-slate-500">Your bag is empty.</p>
          ) : (
            cart.items.map((item) => (
              <div key={`${getCartProductId(item.productId)}:${item.variantSku}`} className="flex flex-wrap justify-between gap-2">
                <span className="min-w-0 break-all">
                  {item.variantSku} × {item.quantity}
                </span>
                <span className="shrink-0">INR {(item.unitPriceSnapshot * item.quantity).toLocaleString("en-IN")}</span>
              </div>
            ))
          )}
          <div className="mt-4 border-t border-slate-200/80 pt-3 flex justify-between font-semibold text-slate-900">
            <span>Estimated Subtotal</span>
            <span>INR {cart.subtotal.toLocaleString("en-IN")}</span>
          </div>
          <p className="flex items-center gap-1.5 pt-2 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-mayra-orange" strokeWidth={1.75} />
            Final amount, GST, and discounts are verified server-side.
          </p>
        </div>

        <button
          type="submit"
          disabled={paymentState !== "idle" || cart.items.length === 0}
          className="mt-6 w-full rounded-lg bg-mayra-orange py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {paymentState === "creating" ? "Creating Order..." : "Pay Securely with Razorpay"}
        </button>
      </div>
    </form>
  );
}
