"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, Truck } from "lucide-react";
import { adminApi, formatDateTime, formatMinorInr } from "@/components/admin/adminApi";
import { ORDER_TRANSITIONS } from "@/components/admin/adminNav";
import {
  Card,
  ConfirmDialog,
  ErrorBanner,
  Field,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
  ToastBanner,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";

interface OrderDetail {
  _id: string;
  orderNumber: string;
  userId?: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  subtotalMinor?: number;
  discount: number;
  discountMinor?: number;
  taxAmount: number;
  taxAmountMinor?: number;
  shippingCost: number;
  shippingCostMinor?: number;
  total: number;
  totalMinor?: number;
  couponCode?: string;
  createdAt: string;
  items: Array<{
    name: string;
    variantSku: string;
    size: string;
    color: string;
    quantity: number;
    unitPrice: number;
    unitPriceMinor?: number;
    taxRate: number;
  }>;
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  statusHistory: Array<{ from: string; to: string; actorId?: string; reason?: string; at: string }>;
  payments: Array<{ _id: string; providerPaymentId?: string; providerOrderId?: string; amountMinor: number; status: string; createdAt: string }>;
  refunds: Array<{ _id: string; providerRefundId?: string; amountMinor: number; status: string; reason: string; createdAt: string }>;
  shipments: Array<{ _id: string; carrierName?: string; trackingNumber?: string; status: string; trackingUrl?: string }>;
}

export default function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { getToken } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [targetStatus, setTargetStatus] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const res = await adminApi<OrderDetail>(`/admin/orders/${id}`, { token });
    if (!res.ok || !res.data) setError(res.error ?? "Order not found.");
    else setOrder(res.data);
    setLoading(false);
  }, [getToken, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyTransition = async () => {
    if (!targetStatus || !order) return;
    setBusy(true);
    setFeedback(null);
    const token = await getToken();
    const res = await adminApi(`/admin/orders/${order._id}/status`, {
      method: "PATCH",
      token,
      body: { orderStatus: targetStatus, ...(reason.trim() ? { reason: reason.trim() } : {}) },
    });
    setBusy(false);
    setTargetStatus(null);
    setReason("");
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Transition failed." });
      return;
    }
    setFeedback({ type: "ok", text: `Order transitioned to ${targetStatus}.` });
    await load();
  };

  const allowedNext = order ? ORDER_TRANSITIONS[order.orderStatus] ?? [] : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce / Orders"
        title={order ? order.orderNumber : "Order Detail"}
        description={order ? `Placed ${formatDateTime(order.createdAt)} · Method: ${order.paymentMethod.toUpperCase()}` : undefined}
        actions={
          <Link href="/admin/orders" className={btnSecondaryCls}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Orders
          </Link>
        }
      />

      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : order ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE1D8] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[#141414]">Immutable Item Snapshots</h2>
                <div className="flex gap-2">
                  <StatusBadge status={order.orderStatus} />
                  <StatusBadge status={order.paymentStatus} />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-xs">
                  <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-4 py-2.5">Item</th>
                      <th className="px-4 py-2.5">Variant</th>
                      <th className="px-4 py-2.5 text-right">Qty</th>
                      <th className="px-4 py-2.5 text-right">Unit Price</th>
                      <th className="px-4 py-2.5 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E8E0]">
                    {order.items.map((item, idx) => {
                      const unitMinor = item.unitPriceMinor ?? Math.round(item.unitPrice * 100);
                      return (
                        <tr key={`${item.variantSku}-${idx}`}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#141414]">{item.name}</p>
                            <p className="font-mono text-[11px] text-stone-400">{item.variantSku}</p>
                          </td>
                          <td className="px-4 py-3 text-stone-600">{[item.size, item.color].filter(Boolean).join(" / ")}</td>
                          <td className="px-4 py-3 text-right">{item.quantity}</td>
                          <td className="px-4 py-3 text-right">{formatMinorInr(unitMinor)}</td>
                          <td className="px-4 py-3 text-right font-semibold">{formatMinorInr(unitMinor * item.quantity)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="space-y-1.5 border-t border-[#EAE1D8] bg-[#FFFBF7] px-5 py-4 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span>{order.subtotalMinor !== undefined ? formatMinorInr(order.subtotalMinor) : `₹${order.subtotal}`}</span></div>
                <div className="flex justify-between"><span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span><span>−{order.discountMinor !== undefined ? formatMinorInr(order.discountMinor) : `₹${order.discount}`}</span></div>
                <div className="flex justify-between"><span>Tax (GST)</span><span>{order.taxAmountMinor !== undefined ? formatMinorInr(order.taxAmountMinor) : `₹${order.taxAmount}`}</span></div>
                <div className="flex justify-between"><span>Shipping</span><span>{order.shippingCostMinor !== undefined ? formatMinorInr(order.shippingCostMinor) : `₹${order.shippingCost}`}</span></div>
                <div className="flex justify-between border-t border-[#E6DCD2] pt-2 text-sm font-semibold text-[#141414]">
                  <span>Total</span>
                  <span>{order.totalMinor !== undefined ? formatMinorInr(order.totalMinor) : `₹${order.total}`}</span>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 text-sm font-semibold text-[#141414]">Status History</h2>
              {order.statusHistory.length === 0 ? (
                <p className="text-xs text-stone-400">No transitions logged yet.</p>
              ) : (
                <ol className="space-y-3 border-l border-[#E6DCD2] pl-4 text-xs">
                  {order.statusHistory.map((h, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-mayra-orange" />
                      <p className="font-semibold text-[#141414]">
                        {h.from} → {h.to}
                      </p>
                      <p className="text-stone-500">
                        {formatDateTime(h.at)} {h.actorId ? `· Actor: ${h.actorId}` : ""}
                      </p>
                      {h.reason && <p className="mt-0.5 text-stone-600">{h.reason}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#141414]">Valid State Transitions</h2>
              {allowedNext.length === 0 ? (
                <p className="mt-2 text-xs text-stone-500">Order is in a terminal state ({order.orderStatus}).</p>
              ) : (
                <div className="mt-3 space-y-3">
                  <Field label="Reason / Audit Note">
                    <input
                      className={inputCls}
                      placeholder="Optional transition note"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    {allowedNext.map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => setTargetStatus(next)}
                        className={next === "CANCELLED" ? "rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100" : `${btnPrimaryCls} px-3 py-1.5 text-xs`}
                      >
                        → {next.replaceAll("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-5 text-xs">
              <h2 className="text-sm font-semibold text-[#141414]">Shipping Address Snapshot</h2>
              <p className="mt-2 font-semibold text-[#141414]">{order.shippingAddress.fullName}</p>
              <p className="mt-1 text-stone-600">{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p className="text-stone-600">{order.shippingAddress.line2}</p>}
              <p className="text-stone-600">
                {order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}
              </p>
              <p className="mt-1 text-stone-500">{order.shippingAddress.phone}</p>
            </Card>

            <Card className="p-5 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#141414]">Payments &amp; Refunds</h2>
                <Link href="/admin/payments" className="text-mayra-orange hover:underline">Manage</Link>
              </div>
              <div className="mt-3 space-y-2">
                {order.payments.map((p) => (
                  <div key={p._id} className="rounded-lg border border-[#EAE1D8] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{formatMinorInr(p.amountMinor)}</span>
                      <StatusBadge status={p.status} />
                    </div>
                    <p className="mt-1 break-all font-mono text-[10px] text-stone-400">{p.providerPaymentId ?? p.providerOrderId ?? p._id}</p>
                  </div>
                ))}
                {order.refunds.map((r) => (
                  <div key={r._id} className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">Refund {formatMinorInr(r.amountMinor)}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-[11px] text-stone-600">{r.reason}</p>
                  </div>
                ))}
                {order.payments.length === 0 && <p className="text-stone-400">No payment records.</p>}
              </div>
            </Card>

            <Card className="p-5 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#141414]">
                  <Truck className="h-4 w-4 text-mayra-orange" /> Shipments
                </h2>
                <Link href="/admin/shipments" className="text-mayra-orange hover:underline">Manage</Link>
              </div>
              <div className="mt-3 space-y-2">
                {order.shipments.map((s) => (
                  <div key={s._id} className="rounded-lg border border-[#EAE1D8] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{s.carrierName ?? "Manual Carrier"}</span>
                      <StatusBadge status={s.status} />
                    </div>
                    {s.trackingNumber && <p className="mt-1 font-mono text-[11px] text-stone-500">{s.trackingNumber}</p>}
                  </div>
                ))}
                {order.shipments.length === 0 && <p className="text-stone-400">No shipments created yet.</p>}
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(targetStatus)}
        title="Confirm Order Status Transition"
        message={`Move order ${order?.orderNumber} from ${order?.orderStatus} to ${targetStatus}? This action is audited.`}
        confirmLabel={`Move to ${targetStatus?.replaceAll("_", " ")}`}
        destructive={targetStatus === "CANCELLED"}
        busy={busy}
        onConfirm={() => void applyTransition()}
        onClose={() => setTargetStatus(null)}
      />
    </div>
  );
}
