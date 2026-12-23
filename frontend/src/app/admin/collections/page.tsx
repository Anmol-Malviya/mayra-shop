"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Edit3, Plus, Star } from "lucide-react";
import { adminApi, formatDate } from "@/components/admin/adminApi";
import {
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  LoadingSkeleton,
  Modal,
  PageHeader,
  StatusBadge,
  ToastBanner,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";
import { CloudinaryUploader } from "@/components/admin/CloudinaryUploader";

interface CollectionRow {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  productIds?: string[];
  featured?: boolean;
  status?: "active" | "inactive";
  publishAt?: string;
  unpublishAt?: string;
  displayOrder?: number;
}

export default function AdminCollectionsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<CollectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CollectionRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    productIdsText: "",
    featured: false,
    status: "active" as "active" | "inactive",
    displayOrder: 0,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi<CollectionRow[]>("/collections");
    if (!res.ok) setError(res.error ?? "Failed to load collections.");
    else setItems(res.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", slug: "", description: "", imageUrl: "", productIdsText: "", featured: false, status: "active", displayOrder: 0 });
    setModalOpen(true);
  };

  const openEdit = (col: CollectionRow) => {
    setEditing(col);
    setForm({
      name: col.name,
      slug: col.slug,
      description: col.description ?? "",
      imageUrl: col.imageUrl ?? "",
      productIdsText: (col.productIds ?? []).join(", "),
      featured: Boolean(col.featured),
      status: col.status ?? "active",
      displayOrder: col.displayOrder ?? 0,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const token = await getToken();
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      ...(form.imageUrl.trim() ? { imageUrl: form.imageUrl.trim() } : {}),
      productIds: form.productIdsText.split(",").map((s) => s.trim()).filter(Boolean),
      featured: form.featured,
      status: form.status,
      displayOrder: Number(form.displayOrder),
    };
    const res = editing
      ? await adminApi(`/admin/collections/${editing._id}`, { method: "PATCH", token, body: payload })
      : await adminApi("/admin/collections", { method: "POST", token, body: payload });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to save collection." });
      return;
    }
    setModalOpen(false);
    setFeedback({ type: "ok", text: editing ? "Collection updated." : "Collection created." });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Collections"
        description="Curate editorial collections, featured status, scheduling, and assigned products."
        actions={
          <button type="button" onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            New Collection
          </button>
        }
      />

      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={4} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No collections found" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Collection</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Featured</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8E0]">
                {items.map((col) => (
                  <tr key={col._id} className="hover:bg-[#FFFBF7]">
                    <td className="px-4 py-3 font-semibold text-[#141414]">
                      <div className="flex items-center gap-3">
                        {col.imageUrl ? (
                          <img src={col.imageUrl} alt={col.name} className="h-10 w-10 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF3EB] text-xs font-bold text-mayra-orange">
                            {col.name[0]}
                          </div>
                        )}
                        <div>
                          <p>{col.name}</p>
                          <p className="text-[11px] font-normal text-stone-400">
                            {(col.productIds?.length ?? 0)} products assigned
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-stone-500">{col.slug}</td>
                    <td className="px-4 py-3 text-stone-500">
                      {col.publishAt ? `${formatDate(col.publishAt)} – ${formatDate(col.unpublishAt)}` : "Always live"}
                    </td>
                    <td className="px-4 py-3">
                      {col.featured ? (
                        <span className="inline-flex items-center gap-1 text-mayra-orange">
                          <Star className="h-3.5 w-3.5 fill-current" /> Yes
                        </span>
                      ) : (
                        <span className="text-stone-400">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={col.status ?? "active"} /></td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => openEdit(col)} className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} title={editing ? `Edit ${editing.name}` : "New Collection"} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required>
              <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Slug" required>
              <input required pattern="^[a-z0-9\-]+$" className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} />
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="space-y-2">
            <Field label="Image URL">
              <input type="url" className={inputCls} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
            </Field>
            <CloudinaryUploader
              folder="mayra-ethnic/collections"
              label="Upload Collection Image"
              onUploaded={({ url }) => setForm((f) => ({ ...f, imageUrl: url }))}
              onError={(msg) => setFeedback({ type: "err", text: msg })}
            />
          </div>
          <Field label="Product IDs" hint="Comma-separated MongoDB ObjectIds">
            <input className={inputCls} value={form.productIdsText} onChange={(e) => setForm({ ...form, productIdsText: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "inactive" })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <Field label="Display Order">
              <input type="number" className={inputCls} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} />
            </Field>
            <label className="mt-6 flex items-center gap-2 text-sm text-stone-700">
              <input type="checkbox" className="accent-mayra-orange" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
              Featured
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? "Saving..." : "Save Collection"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
