"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Search } from "lucide-react";
import {
  adminApi,
  buildQuery,
  formatDateTime,
  formatMinorInr,
  type PaginationMeta,
} from "@/components/admin/adminApi";
import { ORDER_STATUS_LIST } from "@/components/admin/adminNav";
import {
  Card,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  Pagination,
  StatusBadge,
  inputCls,
} from "@/components/admin/AdminUI";

interface OrderRow {
  _id: string;
  orderNumber: string;
  userId?: string;
  shippingAddress?: { fullName?: string; city?: string; state?: string };
  total: number;
  totalMinor?: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
}

export default function AdminOrdersPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<OrderRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [orderNumber, setOrderNumber] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [sort, setSort] = useState("createdAt_desc");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({
      page,
      limit: 20,
      orderNumber: orderNumber || undefined,
      orderStatus: orderStatus || undefined,
      paymentStatus: paymentStatus || undefined,
      sort,
    });
    const res = await adminApi<OrderRow[]>(`/admin/orders${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load orders.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [getToken, orderNumber, orderStatus, page, paymentStatus, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Orders"
        description="Search order snapshots, monitor payment confirmation, and advance fulfillment through valid transitions."
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            className={`${inputCls} pl-9`}
            placeholder="Exact order number..."
            value={orderNumber}
            onChange={(e) => { setPage(1); setOrderNumber(e.target.value); }}
          />
        </div>
        <select className={`${inputCls} sm:w-48`} value={orderStatus} onChange={(e) => { setPage(1); setOrderStatus(e.target.value); }}>
          <option value="">All Order Statuses</option>
          {ORDER_STATUS_LIST.map((s) => (
            <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
          ))}
        </select>
        <select className={`${inputCls} sm:w-44`} value={paymentStatus} onChange={(e) => { setPage(1); setPaymentStatus(e.target.value); }}>
          <option value="">All Payments</option>
          {["pending", "authorized", "captured", "failed", "partially_refunded", "refunded", "disputed"].map((s) => (
            <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
          ))}
        </select>
        <select className={`${inputCls} sm:w-44`} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="createdAt_desc">Newest First</option>
          <option value="createdAt_asc">Oldest First</option>
          <option value="total_desc">Highest Total</option>
          <option value="total_asc">Lowest Total</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={6} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No orders found" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Order Number</th>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3">Payment Status</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((o) => (
                    <tr key={o._id} className="hover:bg-[#FFFBF7]">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${o._id}`} className="font-mono font-semibold text-[#141414] hover:text-mayra-orange">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        <p className="font-medium text-[#141414]">{o.shippingAddress?.fullName ?? "—"}</p>
                        <p className="text-[11px] text-stone-400">
                          {[o.shippingAddress?.city, o.shippingAddress?.state].filter(Boolean).join(", ")}
                        </p>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={o.orderStatus} /></td>
                      <td className="px-4 py-3"><StatusBadge status={o.paymentStatus} /></td>
                      <td className="px-4 py-3 text-right font-semibold text-[#141414]">
                        {o.totalMinor !== undefined ? formatMinorInr(o.totalMinor) : `₹${o.total.toLocaleString("en-IN")}`}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-stone-500">{formatDateTime(o.createdAt)}</td>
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
