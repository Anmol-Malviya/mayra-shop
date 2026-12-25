"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Archive, Edit3, Plus, Search } from "lucide-react";
import { adminApi, buildQuery, formatInr, type PaginationMeta } from "@/components/admin/adminApi";
import {
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  Pagination,
  StatusBadge,
  ToastBanner,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";

interface AdminProductRow {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  categorySlug: string;
  basePrice: number;
  salePrice?: number;
  stock: number;
  variants?: Array<{ sku: string; stock: number; reservedQuantity: number }>;
  images?: Array<{ url: string; isPrimary?: boolean }>;
  status: "draft" | "published" | "archived";
  featured?: boolean;
}

interface CategoryOption {
  _id: string;
  name: string;
  slug: string;
}

export default function AdminProductsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [q, setQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<AdminProductRow | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await adminApi<CategoryOption[]>("/categories");
      if (active && res.ok && Array.isArray(res.data)) {
        setCategories(res.data);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({ q, category: categoryFilter, status: statusFilter, sort, page, limit: 20 });
    const res = await adminApi<AdminProductRow[]>(`/admin/products${qs}`, { token });
    if (!res.ok) setError(res.error ?? "Failed to load products.");
    else {
      setItems(res.data ?? []);
      if (res.meta) setMeta(res.meta);
    }
    setLoading(false);
  }, [categoryFilter, getToken, page, q, sort, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleStatus = async (product: AdminProductRow, nextStatus: "draft" | "published") => {
    setFeedback(null);
    const prevItems = items;
    setItems((current) => {
      const updated = current.map((item) =>
        item._id === product._id ? { ...item, status: nextStatus } : item,
      );
      return statusFilter ? updated.filter((item) => item.status === statusFilter) : updated;
    });
    const token = await getToken();
    const res = await adminApi(`/admin/products/${product._id}/status`, {
      method: "PATCH",
      token,
      body: { status: nextStatus },
    });
    if (!res.ok) {
      setItems(prevItems);
      setFeedback({ type: "err", text: res.error ?? "Failed to update status." });
      return;
    }
    setFeedback({ type: "ok", text: `"${product.name}" marked ${nextStatus}.` });
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    const target = archiveTarget;
    setBusy(true);
    const prevItems = items;
    setItems((current) => {
      const updated = current.map((item) =>
        item._id === target._id ? { ...item, status: "archived" as const } : item,
      );
      return statusFilter ? updated.filter((item) => item.status === statusFilter) : updated;
    });
    const token = await getToken();
    const res = await adminApi(`/admin/products/${target._id}`, {
      method: "DELETE",
      token,
    });
    setBusy(false);
    setArchiveTarget(null);
    if (!res.ok) {
      setItems(prevItems);
      setFeedback({ type: "err", text: res.error ?? "Archive failed." });
      return;
    }
    setFeedback({ type: "ok", text: `"${target.name}" archived.` });
  };

  const getStockCount = (p: AdminProductRow) =>
    p.variants && p.variants.length > 0
      ? p.variants.reduce((s, v) => s + Math.max(0, v.stock - v.reservedQuantity), 0)
      : p.stock;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Create, edit, publish, unpublish, and archive garments in the live catalogue."
        actions={
          <Link href="/admin/products/new" className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            New Product
          </Link>
        }
      />

      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search name, SKU..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          className={`${inputCls} sm:w-48`}
          value={categoryFilter}
          onChange={(e) => {
            setPage(1);
            setCategoryFilter(e.target.value);
          }}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          className={`${inputCls} sm:w-44`}
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
        >
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select
          className={`${inputCls} sm:w-44`}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">Newest</option>
          <option value="featured">Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5">
            <LoadingSkeleton rows={6} />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No products found"
              description="Try clearing filters or create a new garment."
              action={
                <Link href="/admin/products/new" className={btnPrimaryCls}>
                  Create Product
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Available</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8E0]">
                  {items.map((p) => {
                    const img = p.images?.find((i) => i.isPrimary) ?? p.images?.[0];
                    return (
                      <tr key={p._id} className="hover:bg-[#FFFBF7]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md border border-[#EAE1D8] bg-[#FAF6F1]">
                              {img ? (
                                <img src={img.url} alt={p.name} className="h-full w-full object-cover object-top" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[9px] text-stone-400">
                                  IMG
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <Link href={`/admin/products/${p._id}`} className="block truncate font-semibold text-[#141414] hover:text-mayra-orange">
                                {p.name}
                              </Link>
                              <p className="font-mono text-[11px] text-stone-400">{p.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 uppercase text-stone-600">{p.categorySlug}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="font-semibold text-[#141414]">
                            {formatInr(p.salePrice ?? p.basePrice)}
                          </span>
                          {p.salePrice && p.salePrice < p.basePrice && (
                            <span className="ml-1.5 text-[11px] text-stone-400 line-through">
                              {formatInr(p.basePrice)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">{getStockCount(p)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {p.status !== "archived" && (
                              <button
                                type="button"
                                onClick={() =>
                                  void toggleStatus(p, p.status === "published" ? "draft" : "published")
                                }
                                className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}
                              >
                                {p.status === "published" ? "Unpublish" : "Publish"}
                              </button>
                            )}
                            <Link
                              href={`/admin/products/${p._id}`}
                              aria-label={`Edit ${p.name}`}
                              className="rounded-lg border border-[#DED4CA] bg-white p-1.5 text-stone-600 hover:border-mayra-orange/50 hover:text-mayra-orange"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Link>
                            {p.status !== "archived" && (
                              <button
                                type="button"
                                aria-label={`Archive ${p.name}`}
                                onClick={() => setArchiveTarget(p)}
                                className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                              >
                                <Archive className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPage={setPage} />
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive Product"
        message={`Archive "${archiveTarget?.name}"? It will be hidden from the storefront immediately.`}
        confirmLabel="Archive"
        destructive
        busy={busy}
        onConfirm={() => void confirmArchive()}
        onClose={() => setArchiveTarget(null)}
      />
    </div>
  );
}
