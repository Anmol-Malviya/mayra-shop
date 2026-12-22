"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Edit3, Plus } from "lucide-react";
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

const SHIPMENT_STATUSES = [
  "pending",
  "label_created",
  "dispatched",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "rto",
] as const;

interface ShipmentRow {
  _id: string;
  orderId: string;
  provider?: string;
  carrierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  status: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  createdAt: string;
}

export default function AdminShipmentsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<ShipmentRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ShipmentRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [createForm, setCreateForm] = useState({
    orderId: "",
    carrierName: "",
    trackingNumber: "",
    trackingUrl: "",
    orderStatus: "READY_TO_SHIP" as "READY_TO_SHIP" | "SHIPPED",
  });
  const [editForm, setEditForm] = useState({
    status: "dispatched",
    carrierName: "",
    trackingNumber: "",
    trackingUrl: "",
    location: "",
    description: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({ page, limit: 20, status: status || undefined });
    const res = await adminApi<ShipmentRow[]>(`/admin/shipments${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load shipments.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [getToken, page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const token = await getToken();
    const res = await adminApi("/admin/shipments", {
      method: "POST",
      token,
      body: {
        orderId: createForm.orderId.trim(),
        ...(createForm.carrierName.trim() ? { carrierName: createForm.carrierName.trim() } : {}),
        ...(createForm.trackingNumber.trim() ? { trackingNumber: createForm.trackingNumber.trim() } : {}),
        ...(createForm.trackingUrl.trim() ? { trackingUrl: createForm.trackingUrl.trim() } : {}),
        orderStatus: createForm.orderStatus,
      },
    });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to create shipment." });
      return;
    }
    setCreateOpen(false);
    setCreateForm({ orderId: "", carrierName: "", trackingNumber: "", trackingUrl: "", orderStatus: "READY_TO_SHIP" });
    setFeedback({ type: "ok", text: "Manual shipment created and order updated." });
    await load();
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    setFeedback(null);
    const token = await getToken();
    const res = await adminApi(`/admin/shipments/${editTarget._id}`, {
      method: "PATCH",
      token,
      body: {
        status: editForm.status,
        ...(editForm.carrierName.trim() ? { carrierName: editForm.carrierName.trim() } : {}),
        ...(editForm.trackingNumber.trim() ? { trackingNumber: editForm.trackingNumber.trim() } : {}),
        ...(editForm.trackingUrl.trim() ? { trackingUrl: editForm.trackingUrl.trim() } : {}),
        ...(editForm.location.trim() ? { location: editForm.location.trim() } : {}),
        ...(editForm.description.trim() ? { description: editForm.description.trim() } : {}),
      },
    });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to update shipment." });
      return;
    }
    setEditTarget(null);
    setFeedback({ type: "ok", text: "Shipment tracking updated." });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce / Fulfillment"
        title="Shipments"
        description="Manual shipping workflow (courier integration TBD per BD-003). Updates are audited."
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            Create Shipment
          </button>
        }
      />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <select className={`${inputCls} w-48`} value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
        <option value="">All Statuses</option>
        {SHIPMENT_STATUSES.map((s) => (
          <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
        ))}
      </select>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={5} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No shipments created yet" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Carrier</th>
                    <th className="px-4 py-3">Tracking #</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((s) => (
                    <tr key={s._id} className="hover:bg-[#FFFBF7]">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${s.orderId}`} className="font-mono text-mayra-orange hover:underline">
                          {s.orderId.slice(-8)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium">{s.carrierName ?? "Manual"}</td>
                      <td className="px-4 py-3 font-mono text-stone-600">{s.trackingNumber ?? "—"}</td>
                      <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-stone-500">{formatDateTime(s.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setEditTarget(s);
                            setEditForm({
                              status: s.status,
                              carrierName: s.carrierName ?? "",
                              trackingNumber: s.trackingNumber ?? "",
                              trackingUrl: s.trackingUrl ?? "",
                              location: "",
                              description: "",
                            });
                          }}
                          className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Update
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

      <Modal open={createOpen} title="Create Manual Shipment" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Order MongoDB ID" required>
            <input required className={inputCls} value={createForm.orderId} onChange={(e) => setCreateForm({ ...createForm, orderId: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Carrier Name">
              <input className={inputCls} value={createForm.carrierName} onChange={(e) => setCreateForm({ ...createForm, carrierName: e.target.value })} />
            </Field>
            <Field label="Tracking Number">
              <input className={inputCls} value={createForm.trackingNumber} onChange={(e) => setCreateForm({ ...createForm, trackingNumber: e.target.value })} />
            </Field>
          </div>
          <Field label="Tracking URL">
            <input type="url" className={inputCls} value={createForm.trackingUrl} onChange={(e) => setCreateForm({ ...createForm, trackingUrl: e.target.value })} />
          </Field>
          <Field label="Advance Order Status To">
            <select className={inputCls} value={createForm.orderStatus} onChange={(e) => setCreateForm({ ...createForm, orderStatus: e.target.value as "READY_TO_SHIP" | "SHIPPED" })}>
              <option value="READY_TO_SHIP">READY_TO_SHIP</option>
              <option value="SHIPPED">SHIPPED</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? "Creating..." : "Create Shipment"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editTarget)} title="Update Shipment Tracking" onClose={() => setEditTarget(null)}>
        <form onSubmit={handleUpdate} className="space-y-4">
          <Field label="Status">
            <select className={inputCls} value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
              {SHIPMENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
              ))}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Carrier Name"><input className={inputCls} value={editForm.carrierName} onChange={(e) => setEditForm({ ...editForm, carrierName: e.target.value })} /></Field>
            <Field label="Tracking Number"><input className={inputCls} value={editForm.trackingNumber} onChange={(e) => setEditForm({ ...editForm, trackingNumber: e.target.value })} /></Field>
          </div>
          <Field label="Location"><input className={inputCls} value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} /></Field>
          <Field label="Event Description"><input className={inputCls} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? "Updating..." : "Save Tracking"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
