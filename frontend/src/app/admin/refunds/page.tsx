"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { RefreshCw } from "lucide-react";
import {
  adminApi,
  buildQuery,
  formatDateTime,
  formatMinorInr,
  type PaginationMeta,
} from "@/components/admin/adminApi";
import {
  Card,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  Pagination,
  StatusBadge,
  ToastBanner,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";

interface RefundRow {
  _id: string;
  orderId: string;
  paymentId: string;
  providerRefundId?: string;
  amountMinor: number;
  currency: string;
  reason: string;
  status: string;
  initiatedBy?: string;
  createdAt: string;
}

export default function AdminRefundsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<RefundRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({ page, limit: 20, status: status || undefined });
    const res = await adminApi<RefundRow[]>(`/refunds${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load refunds.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [getToken, page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const reconcile = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    const token = await getToken();
    const res = await adminApi(`/refunds/${id}/reconcile`, { method: "POST", token });
    setBusyId(null);
    if (!res.ok) setFeedback({ type: "err", text: res.error ?? "Reconciliation failed." });
    else {
      setFeedback({ type: "ok", text: "Refund status reconciled with Razorpay." });
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce / Finance"
        title="Refunds"
        description="Track refund lifecycle and reconcile initiated refunds directly against Razorpay."
        actions={
          <Link href="/admin/payments" className={btnSecondaryCls}>
            Initiate from Payments
          </Link>
        }
      />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex items-center gap-2">
        <select className={`${inputCls} w-44`} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="initiated">Initiated</option>
          <option value="processed">Processed</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={5} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No refunds recorded" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Refund Ref</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Reconcile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((r) => (
                    <tr key={r._id} className="hover:bg-[#FFFBF7]">
                      <td className="px-4 py-3 font-mono text-[11px]">{r.providerRefundId ?? r._id.slice(-8)}</td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${r.orderId}`} className="font-mono text-mayra-orange hover:underline">
                          {r.orderId.slice(-8)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">{formatMinorInr(r.amountMinor)}</td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-stone-600">{r.reason}</td>
                      <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-stone-500">{formatDateTime(r.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        {r.providerRefundId && r.status !== "processed" && (
                          <button
                            type="button"
                            disabled={busyId === r._id}
                            onClick={() => void reconcile(r._id)}
                            className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${busyId === r._id ? "animate-spin" : ""}`} />
                            Reconcile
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
    </div>
  );
}
