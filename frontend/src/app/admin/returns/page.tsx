"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Check, X } from "lucide-react";
import {
  adminApi,
  buildQuery,
  formatDateTime,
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

interface ReturnRow {
  _id: string;
  orderId: string;
  userId: string;
  reason: string;
  status: string;
  reviewNotes?: string;
  items: Array<{ variantSku: string; quantity: number; restockable?: boolean }>;
  createdAt: string;
}

export default function AdminReturnsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<ReturnRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [review, setReview] = useState<{ row: ReturnRow; mode: "approve" | "reject" } | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [restockNow, setRestockNow] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({ page, limit: 20, status: status || undefined });
    const res = await adminApi<ReturnRow[]>(`/admin/returns${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load return requests.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [getToken, page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!review) return;
    setBusy(true);
    setFeedback(null);
    const token = await getToken();
    const endpoint =
      review.mode === "approve"
        ? `/admin/returns/${review.row._id}/approve`
        : `/admin/returns/${review.row._id}/reject`;
    const res = await adminApi(endpoint, {
      method: "POST",
      token,
      body: {
        ...(reviewNotes.trim() ? { reviewNotes: reviewNotes.trim() } : {}),
        ...(review.mode === "approve" ? { restockNow } : {}),
      },
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Action failed." });
      return;
    }
    setReview(null);
    setReviewNotes("");
    setRestockNow(false);
    setFeedback({
      type: "ok",
      text: `Return request ${review.mode === "approve" ? "approved" : "rejected"}.`,
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce / Fulfillment"
        title="Returns"
        description="Review customer return requests with optional immediate audited restock on approval."
      />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <select className={`${inputCls} w-48`} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
        <option value="">All Statuses</option>
        {["requested", "approved", "rejected", "pickup_scheduled", "received", "inspected", "completed"].map((s) => (
          <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
        ))}
      </select>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={5} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No return requests found" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Requested</th>
                    <th className="px-4 py-3 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((r) => (
                    <tr key={r._id} className="hover:bg-[#FFFBF7]">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${r.orderId}`} className="font-mono text-mayra-orange hover:underline">
                          {r.orderId.slice(-8)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {r.items.map((i) => `${i.variantSku} × ${i.quantity}`).join(", ")}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-stone-700">{r.reason}</td>
                      <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-stone-500">{formatDateTime(r.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        {r.status === "requested" && (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReview({ row: r, mode: "approve" })}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Check className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setReview({ row: r, mode: "reject" })}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                            >
                              <X className="h-3.5 w-3.5" /> Reject
                            </button>
                          </div>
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
        open={Boolean(review)}
        title={review?.mode === "approve" ? "Approve Return Request" : "Reject Return Request"}
        onClose={() => setReview(null)}
      >
        <form onSubmit={submitReview} className="space-y-4">
          <Field label="Review / Inspection Notes">
            <textarea rows={3} className={inputCls} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} />
          </Field>
          {review?.mode === "approve" && (
            <label className="flex items-center gap-2 text-sm text-stone-700">
              <input type="checkbox" className="accent-mayra-orange" checked={restockNow} onChange={(e) => setRestockNow(e.target.checked)} />
              Mark completed and restock items into inventory immediately
            </label>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReview(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={busy} className={review?.mode === "reject" ? "rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700" : btnPrimaryCls}>
              {busy ? "Saving..." : review?.mode === "approve" ? "Confirm Approval" : "Confirm Rejection"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
