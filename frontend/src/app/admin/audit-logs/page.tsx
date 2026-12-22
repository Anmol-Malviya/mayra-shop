"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Lock, Search } from "lucide-react";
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
  LoadingSkeleton,
  Modal,
  PageHeader,
  Pagination,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";

interface AuditRow {
  _id: string;
  actor: string;
  role: string;
  action: string;
  resource: string;
  requestId?: string;
  reason?: string;
  changes?: Record<string, unknown>;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<AuditRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [resource, setResource] = useState("");
  const [requestId, setRequestId] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AuditRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({
      page,
      limit: 20,
      actor: actor || undefined,
      action: action || undefined,
      resource: resource || undefined,
      requestId: requestId || undefined,
    });
    const res = await adminApi<AuditRow[]>(`/admin/audit-logs${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load audit logs.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [action, actor, getToken, page, requestId, resource]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Audit Logs"
        description="Read-only append-only evidence log. No edit or delete operations exist for any role."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600">
            <Lock className="h-3.5 w-3.5 text-mayra-orange" /> Immutable
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input className={`${inputCls} pl-9`} placeholder="Actor ID..." value={actor} onChange={(e) => { setPage(1); setActor(e.target.value); }} />
        </div>
        <input className={inputCls} placeholder="Action (e.g. order.status.updated)" value={action} onChange={(e) => { setPage(1); setAction(e.target.value); }} />
        <input className={inputCls} placeholder="Resource (e.g. product:...)" value={resource} onChange={(e) => { setPage(1); setResource(e.target.value); }} />
        <input className={inputCls} placeholder="Request ID..." value={requestId} onChange={(e) => { setPage(1); setRequestId(e.target.value); }} />
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={6} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No audit logs match these filters" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor / Role</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((row) => (
                    <tr key={row._id} className="hover:bg-[#FFFBF7]">
                      <td className="whitespace-nowrap px-4 py-3 text-stone-500">{formatDateTime(row.createdAt)}</td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-[11px] font-medium text-[#141414]">{row.actor}</p>
                        <p className="text-[10px] uppercase tracking-wider text-mayra-orange">{row.role}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] font-semibold text-[#141414]">{row.action}</td>
                      <td className="max-w-[180px] truncate px-4 py-3 font-mono text-[11px] text-stone-600">{row.resource}</td>
                      <td className="max-w-[180px] truncate px-4 py-3 text-stone-500">{row.reason ?? "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => setSelected(row)} className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
                          Inspect
                        </button>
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

      <Modal open={Boolean(selected)} title="Audit Event Detail (Read-Only)" onClose={() => setSelected(null)} maxWidth="max-w-2xl">
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2 sm:grid-cols-2">
              <div><span className="text-stone-400">Action</span><p className="font-mono font-semibold">{selected.action}</p></div>
              <div><span className="text-stone-400">Timestamp</span><p>{formatDateTime(selected.createdAt)}</p></div>
              <div><span className="text-stone-400">Actor</span><p className="break-all font-mono">{selected.actor}</p></div>
              <div><span className="text-stone-400">Role</span><p className="uppercase">{selected.role}</p></div>
              <div><span className="text-stone-400">Resource</span><p className="break-all font-mono">{selected.resource}</p></div>
              <div><span className="text-stone-400">Request ID</span><p className="break-all font-mono">{selected.requestId ?? "—"}</p></div>
            </div>
            {selected.reason && (
              <div>
                <span className="text-stone-400">Reason</span>
                <p className="mt-0.5 text-stone-700">{selected.reason}</p>
              </div>
            )}
            <div>
              <span className="text-stone-400">Redacted Change Payload</span>
              <pre className="mt-1 max-h-64 overflow-auto rounded-lg border border-[#EAE1D8] bg-[#FAF6F1] p-3 font-mono text-[11px] text-stone-800">
                {JSON.stringify(selected.changes ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
