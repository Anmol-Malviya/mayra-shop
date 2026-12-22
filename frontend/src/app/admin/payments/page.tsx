"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { CheckCircle2, Search, Undo2 } from "lucide-react";
import {
  adminApi,
  buildQuery,
  formatDateTime,
  formatMinorInr,
  generateIdempotencyKey,
  type PaginationMeta,
} from "@/components/admin/adminApi";
import {
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Pagination,
  StatusBadge,
  ToastBanner,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";

interface PaymentRow {
  _id: string;
  orderId: string;
  userId: string;
  provider: string;
  providerOrderId?: string;
  providerPaymentId?: string;
  amountMinor: number;
  currency: string;
  status: string;
  reconciled?: boolean;
  failureReason?: string;
  createdAt: string;
}

export default function AdminPaymentsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<PaymentRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [status, setStatus] = useState("");
  const [reconciled, setReconciled] = useState("");
  const [providerPaymentId, setProviderPaymentId] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [refundTarget, setRefundTarget] = useState<PaymentRow | null>(null);
  const [refundRupees, setRefundRupees] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({
      page,
      limit: 20,
      status: status || undefined,
      reconciled: reconciled || undefined,
      providerPaymentId: providerPaymentId || undefined,
    });
    const res = await adminApi<PaymentRow[]>(`/admin/payments${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load payments.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [getToken, page, providerPaymentId, reconciled, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    const amountMinor = Math.round(Number(refundRupees) * 100);
    if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
      setFeedback({ type: "err", text: "Enter a valid positive refund amount." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const token = await getToken();
    const res = await adminApi("/refunds", {
      method: "POST",
      token,
      idempotencyKey: generateIdempotencyKey("ref"),
      body: {
        paymentId: refundTarget._id,
        amountMinor,
        reason: refundReason.trim(),
      },
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Refund failed." });
      return;
    }
    setRefundTarget(null);
    setRefundRupees("");
    setRefundReason("");
    setFeedback({ type: "ok", text: "Refund initiated via Razorpay (idempotent & audited)." });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce / Finance"
        title="Payments"
        description="Razorpay payment ledger with server verification status and authorized idempotent refund initiation."
      />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            className={`${inputCls} pl-9`}
            placeholder="Provider payment ID..."
            value={providerPaymentId}
            onChange={(e) => { setPage(1); setProviderPaymentId(e.target.value); }}
          />
        </div>
        <select className={`${inputCls} sm:w-44`} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All Statuses</option>
          {["pending", "authorized", "captured", "failed", "partially_refunded", "refunded", "disputed"].map((s) => (
            <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
          ))}
        </select>
        <select className={`${inputCls} sm:w-44`} value={reconciled} onChange={(e) => { setPage(1); setReconciled(e.target.value); }}>
          <option value="">All Reconciliation</option>
          <option value="true">Reconciled</option>
          <option value="false">Pending Check</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={6} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No payment records found" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Provider Refs</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Reconciled</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((p) => (
                    <tr key={p._id} className="hover:bg-[#FFFBF7]">
                      <td className="px-4 py-3">
                        <p className="font-mono font-medium text-[#141414]">{p.providerPaymentId ?? "—"}</p>
                        <p className="font-mono text-[10px] text-stone-400">{p.providerOrderId ?? ""}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${p.orderId}`} className="font-mono text-mayra-orange hover:underline">
                          {p.orderId.slice(-8)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#141414]">{formatMinorInr(p.amountMinor)}</td>
                      <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                      <td className="px-4 py-3">
                        {p.reconciled ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Yes</span>
                        ) : (
                          <span className="text-stone-400">Pending</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-stone-500">{formatDateTime(p.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        {["captured", "partially_refunded", "disputed"].includes(p.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefundTarget(p);
                              setRefundRupees(String(p.amountMinor / 100));
                            }}
                            className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}
                          >
                            <Undo2 className="h-3.5 w-3.5" />
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(refundTarget)}
        title="Initiate Razorpay Refund"
        description={
          refundTarget
            ? `Payment ${refundTarget.providerPaymentId ?? refundTarget._id} · Max ${formatMinorInr(refundTarget.amountMinor)}`
            : undefined
        }
        onClose={() => setRefundTarget(null)}
      >
        <form onSubmit={handleRefund} className="space-y-4">
          <Field label="Refund Amount (₹)" required hint="Server enforces remaining refundable balance">
            <input
              required
              type="number"
              step="0.01"
              min="1"
              className={inputCls}
              value={refundRupees}
              onChange={(e) => setRefundRupees(e.target.value)}
            />
          </Field>
          <Field label="Audit Reason" required>
            <textarea
              required
              minLength={3}
              rows={2}
              className={inputCls}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
            />
          </Field>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            This triggers a live Razorpay refund API call with a unique Idempotency-Key and records an immutable audit entry.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRefundTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={busy} className={btnPrimaryCls}>{busy ? "Processing..." : "Confirm Refund"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
