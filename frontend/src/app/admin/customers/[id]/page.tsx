"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { adminApi, formatDate, formatMinorInr } from "@/components/admin/adminApi";
import {
  Card,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
  btnSecondaryCls,
} from "@/components/admin/AdminUI";

interface CustomerDetail {
  _id: string;
  clerkUserId: string;
  name?: string;
  email: string;
  phone?: string;
  status: string;
  createdAt: string;
}

interface OrderRow {
  _id: string;
  orderNumber: string;
  total: number;
  totalMinor?: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
}

export default function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { getToken } = useAuth();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const res = await adminApi<CustomerDetail>(`/admin/users/${id}`, { token });
    if (!res.ok || !res.data) {
      setError(res.error ?? "Customer not found.");
      setLoading(false);
      return;
    }
    setCustomer(res.data);
    const ordRes = await adminApi<OrderRow[]>(`/admin/orders?userId=${encodeURIComponent(res.data._id)}&limit=20`, { token });
    if (ordRes.ok) setOrders(ordRes.data ?? []);
    setLoading(false);
  }, [getToken, id]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce / Customers"
        title={customer?.name || "Customer Detail"}
        description={customer?.email}
        actions={
          <Link href="/admin/customers" className={btnSecondaryCls}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Customers
          </Link>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : customer ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-5 text-sm lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[#141414]">Profile Summary</h2>
              <StatusBadge status={customer.status} />
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div><dt className="text-stone-400">Name</dt><dd className="font-medium">{customer.name || "—"}</dd></div>
              <div><dt className="text-stone-400">Email</dt><dd className="break-all font-medium">{customer.email}</dd></div>
              <div><dt className="text-stone-400">Phone</dt><dd className="font-medium">{customer.phone ?? "—"}</dd></div>
              <div><dt className="text-stone-400">Joined</dt><dd className="font-medium">{formatDate(customer.createdAt)}</dd></div>
            </dl>
          </Card>

          <Card className="overflow-hidden lg:col-span-8">
            <div className="border-b border-[#EAE1D8] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#141414]">Recent Orders</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Payment</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td className="px-4 py-3"><Link href={`/admin/orders/${o._id}`} className="font-mono font-semibold hover:text-mayra-orange">{o.orderNumber}</Link></td>
                      <td className="px-4 py-3"><StatusBadge status={o.orderStatus} /></td>
                      <td className="px-4 py-3"><StatusBadge status={o.paymentStatus} /></td>
                      <td className="px-4 py-3 text-right font-semibold">{o.totalMinor !== undefined ? formatMinorInr(o.totalMinor) : `₹${o.total}`}</td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-stone-400">No orders associated with this customer record.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
