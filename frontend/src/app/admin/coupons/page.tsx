"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Edit3, Plus, Search } from "lucide-react";
import {
  adminApi,
  buildQuery,
  formatDate,
  formatInr,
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

interface CouponRow {
  _id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  validFrom?: string;
  validUntil?: string;
  usageLimit?: number;
  perUserLimit?: number;
  usedCount: number;
  stackable: boolean;
  isActive: boolean;
  usageSummary?: { usedCount: number; usageLimit: number | null; remaining: number | null };
}

export default function AdminCouponsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<CouponRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CouponRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: 10,
    minOrderValue: 0,
    maxDiscount: "",
    validFrom: "",
    validUntil: "",
    usageLimit: "",
    perUserLimit: "",
    isActive: true,
    reason: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({ page, limit: 20, search: search || undefined, isActive: isActiveFilter || undefined });
    const res = await adminApi<CouponRow[]>(`/admin/coupons${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load coupons.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [getToken, isActiveFilter, page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ code: "", discountType: "percentage", discountValue: 10, minOrderValue: 0, maxDiscount: "", validFrom: "", validUntil: "", usageLimit: "", perUserLimit: "", isActive: true, reason: "" });
    setModalOpen(true);
  };

  const openEdit = (c: CouponRow) => {
    setEditing(c);
    setForm({
      code: c.code,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderValue: c.minOrderValue,
      maxDiscount: c.maxDiscount !== undefined ? String(c.maxDiscount) : "",
      validFrom: c.validFrom ? c.validFrom.slice(0, 10) : "",
      validUntil: c.validUntil ? c.validUntil.slice(0, 10) : "",
      usageLimit: c.usageLimit !== undefined ? String(c.usageLimit) : "",
      perUserLimit: c.perUserLimit !== undefined ? String(c.perUserLimit) : "",
      isActive: c.isActive,
      reason: "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const token = await getToken();
    const payload = editing
      ? {
          discountValue: Number(form.discountValue),
          minOrderValue: Number(form.minOrderValue),
          maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
          validFrom: form.validFrom ? new Date(`${form.validFrom}T00:00:00Z`).toISOString() : null,
          validUntil: form.validUntil ? new Date(`${form.validUntil}T23:59:59Z`).toISOString() : null,
          usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
          perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : null,
          isActive: form.isActive,
          ...(form.reason.trim() ? { reason: form.reason.trim() } : {}),
        }
      : {
          code: form.code.trim().toUpperCase(),
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minOrderValue: Number(form.minOrderValue),
          ...(form.maxDiscount ? { maxDiscount: Number(form.maxDiscount) } : {}),
          ...(form.validFrom ? { validFrom: new Date(`${form.validFrom}T00:00:00Z`).toISOString() } : {}),
          ...(form.validUntil ? { validUntil: new Date(`${form.validUntil}T23:59:59Z`).toISOString() } : {}),
          ...(form.usageLimit ? { usageLimit: Number(form.usageLimit) } : {}),
          ...(form.perUserLimit ? { perUserLimit: Number(form.perUserLimit) } : {}),
          stackable: false,
          isActive: form.isActive,
        };
    const res = editing
      ? await adminApi(`/admin/coupons/${editing._id}`, { method: "PATCH", token, body: payload })
      : await adminApi("/admin/coupons", { method: "POST", token, body: payload });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to save coupon." });
      return;
    }
    setModalOpen(false);
    setFeedback({ type: "ok", text: editing ? "Coupon updated." : "Coupon created." });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Coupons"
        description="Single-coupon promotions (stacking disabled by default per BD-009) with atomic redemption limits."
        actions={
          <button type="button" onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            New Coupon
          </button>
        }
      />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            className={`${inputCls} pl-9`}
            placeholder="Search coupon code..."
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          />
        </div>
        <select className={`${inputCls} sm:w-44`} value={isActiveFilter} onChange={(e) => { setPage(1); setIsActiveFilter(e.target.value); }}>
          <option value="">All States</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={5} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No coupons configured" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Min Order</th>
                    <th className="px-4 py-3">Usage</th>
                    <th className="px-4 py-3">Validity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((c) => (
                    <tr key={c._id} className="hover:bg-[#FFFBF7]">
                      <td className="px-4 py-3 font-mono font-semibold text-[#141414]">{c.code}</td>
                      <td className="px-4 py-3">
                        {c.discountType === "percentage" ? `${c.discountValue}%` : formatInr(c.discountValue)}
                        {c.maxDiscount ? ` (cap ${formatInr(c.maxDiscount)})` : ""}
                      </td>
                      <td className="px-4 py-3">{formatInr(c.minOrderValue)}</td>
                      <td className="px-4 py-3">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                      <td className="px-4 py-3 text-stone-500">
                        {c.validFrom || c.validUntil ? `${formatDate(c.validFrom)} – ${formatDate(c.validUntil)}` : "No expiry"}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={c.isActive ? "active" : "inactive"} /></td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => openEdit(c)} className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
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

      <Modal open={modalOpen} title={editing ? `Edit ${editing.code}` : "New Coupon"} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Code" required>
              <input required disabled={Boolean(editing)} className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="FESTIVE10" />
            </Field>
            <Field label="Discount Type">
              <select disabled={Boolean(editing)} className={inputCls} value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as "percentage" | "fixed" })}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </Field>
            <Field label="Discount Value" required>
              <input required type="number" min={0} className={inputCls} value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} />
            </Field>
            <Field label="Min Order Value (₹)">
              <input type="number" min={0} className={inputCls} value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })} />
            </Field>
            <Field label="Max Discount Cap (₹)">
              <input type="number" min={0} className={inputCls} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} />
            </Field>
            <Field label="Total Usage Limit">
              <input type="number" min={1} className={inputCls} value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
            </Field>
            <Field label="Valid From">
              <input type="date" className={inputCls} value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
            </Field>
            <Field label="Valid Until">
              <input type="date" className={inputCls} value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
            </Field>
          </div>
          {editing && (
            <Field label="Audit Reason">
              <input className={inputCls} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </Field>
          )}
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" className="accent-mayra-orange" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? "Saving..." : "Save Coupon"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
