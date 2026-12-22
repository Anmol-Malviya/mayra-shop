"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { AlertTriangle, History, PackageCheck, Search, SlidersHorizontal } from "lucide-react";
import {
  adminApi,
  buildQuery,
  formatDateTime,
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

interface StockRow {
  productId: string;
  productName: string;
  status: string;
  variantSku: string;
  size?: string;
  color?: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  isLowStock: boolean;
}

interface LedgerRow {
  _id: string;
  productId: string;
  variantSku: string;
  movementType: string;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  referenceId: string;
  actorId: string;
  reason?: string;
  createdAt: string;
}

export default function AdminInventoryPage() {
  const { getToken } = useAuth();
  const [tab, setTab] = useState<"stock" | "ledger">("stock");
  const [stockRows, setStockRows] = useState<StockRow[]>([]);
  const [stockMeta, setStockMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [ledgerRows, setLedgerRows] = useState<LedgerRow[]>([]);
  const [ledgerMeta, setLedgerMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [movementType, setMovementType] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [adjustTarget, setAdjustTarget] = useState<StockRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    operation: "receipt" as "receipt" | "adjustment" | "damage" | "reconciliation",
    quantityDelta: 1,
    reason: "",
    referenceId: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    if (tab === "stock") {
      const qs = buildQuery({
        page,
        limit: 20,
        search,
        lowStock: lowStockOnly ? "true" : undefined,
      });
      const res = await adminApi<StockRow[]>(`/admin/inventory${qs}`, { token });
      if (!res.ok) setError(res.error ?? "Failed to load inventory.");
      else {
        setStockRows(res.data ?? []);
        if (res.meta) setStockMeta(res.meta);
      }
    } else {
      const qs = buildQuery({
        page,
        limit: 20,
        variantSku: search || undefined,
        movementType: movementType || undefined,
      });
      const res = await adminApi<LedgerRow[]>(`/admin/inventory/ledger${qs}`, { token });
      if (!res.ok) setError(res.error ?? "Failed to load inventory ledger.");
      else {
        setLedgerRows(res.data ?? []);
        if (res.meta) setLedgerMeta(res.meta);
      }
    }
    setLoading(false);
  }, [getToken, lowStockOnly, movementType, page, search, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    setFeedback(null);
    const token = await getToken();
    const res = await adminApi("/admin/inventory/adjustments", {
      method: "POST",
      token,
      idempotencyKey: generateIdempotencyKey("inv"),
      body: {
        productId: adjustTarget.productId,
        variantSku: adjustTarget.variantSku,
        operation: adjustForm.operation,
        quantityDelta: Number(adjustForm.quantityDelta),
        reason: adjustForm.reason.trim(),
        referenceId: adjustForm.referenceId.trim(),
      },
    });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Adjustment failed." });
      return;
    }
    setAdjustTarget(null);
    setAdjustForm({ operation: "receipt", quantityDelta: 1, reason: "", referenceId: "" });
    setFeedback({ type: "ok", text: `Stock updated for ${adjustTarget.variantSku}. Ledger entry recorded.` });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Inventory &amp; Ledger"
        description="Atomic stock levels, active reservations, idempotent manual adjustments, and immutable ledger history."
      />

      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl border border-[#EAE1D8] bg-white p-1">
          <button
            type="button"
            onClick={() => { setTab("stock"); setPage(1); }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === "stock" ? "bg-mayra-orange text-white" : "text-stone-600 hover:bg-[#FFF3EB]"
            }`}
          >
            <PackageCheck className="h-3.5 w-3.5" />
            Stock Levels
          </button>
          <button
            type="button"
            onClick={() => { setTab("ledger"); setPage(1); }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === "ledger" ? "bg-mayra-orange text-white" : "text-stone-600 hover:bg-[#FFF3EB]"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Ledger History
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              className={`${inputCls} pl-9 sm:w-60`}
              placeholder={tab === "stock" ? "Search product or SKU..." : "Filter by SKU..."}
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            />
          </div>
          {tab === "stock" ? (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DED4CA] bg-white px-3 py-2 text-xs font-medium text-stone-700">
              <input
                type="checkbox"
                className="accent-mayra-orange"
                checked={lowStockOnly}
                onChange={(e) => { setPage(1); setLowStockOnly(e.target.checked); }}
              />
              Low Stock Only
            </label>
          ) : (
            <select
              className={`${inputCls} sm:w-44`}
              value={movementType}
              onChange={(e) => { setPage(1); setMovementType(e.target.value); }}
            >
              <option value="">All Movements</option>
              <option value="reserve">Reserve</option>
              <option value="release">Release</option>
              <option value="confirm">Confirm</option>
              <option value="expire">Expire</option>
              <option value="manual_adjust">Manual Adjust</option>
              <option value="return_restock">Return Restock</option>
            </select>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={6} /></div>
        ) : tab === "stock" ? (
          stockRows.length === 0 ? (
            <div className="p-6"><EmptyState title="No matching SKUs" /></div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-4 py-3">Product / SKU</th>
                      <th className="px-4 py-3">Variant</th>
                      <th className="px-4 py-3 text-right">On Hand</th>
                      <th className="px-4 py-3 text-right">Reserved</th>
                      <th className="px-4 py-3 text-right">Available</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E8E0]">
                    {stockRows.map((row) => (
                      <tr key={`${row.productId}-${row.variantSku}`} className="hover:bg-[#FFFBF7]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#141414]">{row.productName}</p>
                          <p className="font-mono text-[11px] text-stone-400">{row.variantSku}</p>
                        </td>
                        <td className="px-4 py-3 text-stone-600">
                          {[row.size, row.color].filter(Boolean).join(" / ") || "Standard"}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">{row.onHand}</td>
                        <td className="px-4 py-3 text-right text-stone-500">{row.reserved}</td>
                        <td className="px-4 py-3 text-right font-semibold text-[#141414]">
                          {row.available}
                          {row.isLowStock && (
                            <AlertTriangle className="ml-1 inline h-3.5 w-3.5 text-amber-600" />
                          )}
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setAdjustTarget(row)}
                            className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Adjust
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={stockMeta} onPage={setPage} />
            </>
          )
        ) : ledgerRows.length === 0 ? (
          <div className="p-6"><EmptyState title="No ledger entries yet" /></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Movement</th>
                    <th className="px-4 py-3 text-right">Delta</th>
                    <th className="px-4 py-3 text-right">Before → After</th>
                    <th className="px-4 py-3">Actor / Ref</th>
                    <th className="px-4 py-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {ledgerRows.map((entry) => (
                    <tr key={entry._id} className="hover:bg-[#FFFBF7]">
                      <td className="whitespace-nowrap px-4 py-3 text-stone-500">{formatDateTime(entry.createdAt)}</td>
                      <td className="px-4 py-3 font-mono font-medium">{entry.variantSku}</td>
                      <td className="px-4 py-3"><StatusBadge status={entry.movementType} /></td>
                      <td className={`px-4 py-3 text-right font-semibold ${entry.quantityDelta >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                        {entry.quantityDelta > 0 ? `+${entry.quantityDelta}` : entry.quantityDelta}
                      </td>
                      <td className="px-4 py-3 text-right text-stone-600">
                        {entry.previousStock} → <strong>{entry.newStock}</strong>
                      </td>
                      <td className="px-4 py-3">
                        <p className="truncate font-mono text-[11px] text-stone-700">{entry.actorId}</p>
                        <p className="truncate text-[10px] text-stone-400">Ref: {entry.referenceId}</p>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-stone-600">{entry.reason ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={ledgerMeta} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(adjustTarget)}
        title={`Adjust Stock: ${adjustTarget?.variantSku ?? ""}`}
        description={
          adjustTarget
            ? `On hand: ${adjustTarget.onHand} · Reserved: ${adjustTarget.reserved} · Available: ${adjustTarget.available}`
            : undefined
        }
        onClose={() => setAdjustTarget(null)}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Operation" required>
              <select
                className={inputCls}
                value={adjustForm.operation}
                onChange={(e) =>
                  setAdjustForm({ ...adjustForm, operation: e.target.value as typeof adjustForm.operation })
                }
              >
                <option value="receipt">Receipt (Add Stock)</option>
                <option value="adjustment">Manual Adjustment</option>
                <option value="damage">Damaged Stock (Use negative)</option>
                <option value="reconciliation">Reconciliation</option>
              </select>
            </Field>
            <Field label="Quantity Delta" required hint="Non-zero integer (e.g. +10 or -2)">
              <input
                required
                type="number"
                className={inputCls}
                value={adjustForm.quantityDelta}
                onChange={(e) => setAdjustForm({ ...adjustForm, quantityDelta: Number(e.target.value) })}
              />
            </Field>
          </div>
          <Field label="Reference ID" required hint="PO number, audit ref, or damage report ID">
            <input
              required
              className={inputCls}
              value={adjustForm.referenceId}
              onChange={(e) => setAdjustForm({ ...adjustForm, referenceId: e.target.value })}
              placeholder="PO-2026-0042"
            />
          </Field>
          <Field label="Reason" required hint="Recorded permanently in inventory ledger &amp; audit log">
            <textarea
              required
              minLength={3}
              rows={2}
              className={inputCls}
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAdjustTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Applying..." : "Apply Adjustment"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
