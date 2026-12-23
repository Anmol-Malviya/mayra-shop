"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Edit3, Plus } from "lucide-react";
import { adminApi } from "@/components/admin/adminApi";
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

interface CategoryRow {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  parentId?: string | null;
  status?: "active" | "inactive";
  displayOrder?: number;
  seo?: { title?: string; description?: string };
}

export default function AdminCategoriesPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    parentId: "",
    status: "active" as "active" | "inactive",
    displayOrder: 0,
    seoTitle: "",
    seoDescription: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi<CategoryRow[]>("/categories");
    if (!res.ok) setError(res.error ?? "Failed to load categories.");
    else setItems(res.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", slug: "", description: "", imageUrl: "", parentId: "", status: "active", displayOrder: 0, seoTitle: "", seoDescription: "" });
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryRow) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? "",
      imageUrl: cat.imageUrl ?? "",
      parentId: cat.parentId ?? "",
      status: cat.status ?? "active",
      displayOrder: cat.displayOrder ?? 0,
      seoTitle: cat.seo?.title ?? "",
      seoDescription: cat.seo?.description ?? "",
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
      parentId: form.parentId ? form.parentId : null,
      status: form.status,
      displayOrder: Number(form.displayOrder),
      seo: {
        ...(form.seoTitle.trim() ? { title: form.seoTitle.trim() } : {}),
        ...(form.seoDescription.trim() ? { description: form.seoDescription.trim() } : {}),
      },
    };
    const res = editing
      ? await adminApi(`/admin/categories/${editing._id}`, { method: "PATCH", token, body: payload })
      : await adminApi("/admin/categories", { method: "POST", token, body: payload });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to save category." });
      return;
    }
    setModalOpen(false);
    setFeedback({ type: "ok", text: editing ? "Category updated." : "Category created." });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Manage product taxonomy, parent hierarchy (cycle-validated on server), images, and SEO."
        actions={
          <button type="button" onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            New Category
          </button>
        }
      />

      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={4} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No categories yet" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8E0]">
                {items.map((cat) => (
                  <tr key={cat._id} className="hover:bg-[#FFFBF7]">
                    <td className="px-4 py-3 font-semibold text-[#141414]">
                      <div className="flex items-center gap-3">
                        {cat.imageUrl ? (
                          <img src={cat.imageUrl} alt={cat.name} className="h-9 w-9 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF3EB] text-xs font-bold text-mayra-orange">
                            {cat.name[0]}
                          </div>
                        )}
                        <div>
                          <p>{cat.name}</p>
                          {cat.description && <p className="max-w-xs truncate font-normal text-stone-400">{cat.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-stone-500">{cat.slug}</td>
                    <td className="px-4 py-3">{cat.displayOrder ?? 0}</td>
                    <td className="px-4 py-3"><StatusBadge status={cat.status ?? "active"} /></td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => openEdit(cat)} className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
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

      <Modal open={modalOpen} title={editing ? `Edit ${editing.name}` : "New Category"} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Field label="Category Name" required>
                <input
                  required
                  placeholder="e.g. Sherwanis"
                  className={inputCls}
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const autoSlug = name
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9\s-]/g, "")
                      .replace(/\s+/g, "-")
                      .replace(/-+/g, "-");
                    setForm((f) => ({
                      ...f,
                      name,
                      slug: editing ? f.slug : autoSlug,
                    }));
                  }}
                />
              </Field>
            </div>
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "inactive" })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
          </div>

          <div className="space-y-2">
            <CloudinaryUploader
              folder="mayra-ethnic/categories"
              label="Upload Category Image"
              onUploaded={({ url }) => setForm((f) => ({ ...f, imageUrl: url }))}
              onError={(msg) => setFeedback({ type: "err", text: msg })}
            />
            {form.imageUrl && (
              <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-2">
                <img src={form.imageUrl} alt="Preview" className="h-12 w-12 rounded-md object-cover" />
                <span className="truncate text-xs text-stone-500">{form.imageUrl}</span>
              </div>
            )}
          </div>

          <details className="rounded-lg border border-stone-200 bg-stone-50/60 p-3">
            <summary className="cursor-pointer text-xs font-medium text-stone-600 select-none">
              Advanced options (Slug, Description, Parent, SEO)
            </summary>
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Slug" required>
                  <input required pattern="^[a-z0-9\-]+$" className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} />
                </Field>
                <Field label="Image URL">
                  <input type="url" className={inputCls} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
                </Field>
              </div>
              <Field label="Description">
                <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Parent Category">
                  <select className={inputCls} value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
                    <option value="">None (Root)</option>
                    {items.filter((c) => c._id !== editing?._id).map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Display Order">
                  <input type="number" className={inputCls} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="SEO Title">
                  <input maxLength={70} className={inputCls} value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} />
                </Field>
                <Field label="SEO Description">
                  <input maxLength={170} className={inputCls} value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} />
                </Field>
              </div>
            </div>
          </details>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? "Saving..." : "Save Category"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
