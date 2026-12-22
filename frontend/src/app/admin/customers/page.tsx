"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Search } from "lucide-react";
import { adminApi, buildQuery, formatDate, type PaginationMeta } from "@/components/admin/adminApi";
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

interface CustomerRow {
  _id: string;
  clerkUserId: string;
  name?: string;
  email: string;
  phone?: string;
  status: string;
  createdAt: string;
}

export default function AdminCustomersPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<CustomerRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({ page, limit: 20, search: search || undefined, status: status || undefined });
    const res = await adminApi<CustomerRow[]>(`/admin/users${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load customers.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [getToken, page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Customers"
        description="Read-only minimized customer directory. Click a row to view account status and order context."
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            className={`${inputCls} pl-9`}
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          />
        </div>
        <select className={`${inputCls} sm:w-44`} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="deactivated">Deactivated</option>
          <option value="deleted">Deleted</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={6} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No customers found" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((u) => (
                    <tr key={u._id} className="hover:bg-[#FFFBF7]">
                      <td className="px-4 py-3">
                        <Link href={`/admin/customers/${u._id}`} className="font-semibold text-[#141414] hover:text-mayra-orange">
                          {u.name || "Customer"}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-stone-600">{u.email}</td>
                      <td className="px-4 py-3 text-stone-500">{u.phone ?? "—"}</td>
                      <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                      <td className="px-4 py-3 text-right text-stone-500">{formatDate(u.createdAt)}</td>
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
