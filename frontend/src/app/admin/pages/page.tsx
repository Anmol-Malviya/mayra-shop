"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Edit3, Plus } from "lucide-react";
import { adminApi, formatDateTime } from "@/components/admin/adminApi";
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

interface PageRow {
  _id: string;
  title: string;
  slug: string;
  content: string;
  status: "draft" | "published" | "archived";
  seo?: { title?: string; description?: string; canonicalUrl?: string; noIndex?: boolean };
  updatedAt?: string;
}

export default function AdminPagesCmsPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PageRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    content: "",
    status: "draft" as "draft" | "published" | "archived",
    seoTitle: "",
    seoDescription: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const res = await adminApi<PageRow[]>("/admin/pages", { token });
    if (!res.ok) setError(res.error ?? "Failed to load CMS pages.");
    else setItems(res.data ?? []);
    setLoading(false);
  }, [getToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", slug: "", content: "", status: "draft", seoTitle: "", seoDescription: "" });
    setModalOpen(true);
  };

  const openEdit = (p: PageRow) => {
    setEditing(p);
    setForm({
      title: p.title,
      slug: p.slug,
      content: p.content ?? "",
      status: p.status,
      seoTitle: p.seo?.title ?? "",
      seoDescription: p.seo?.description ?? "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const token = await getToken();
    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim().toLowerCase(),
      content: form.content,
      status: form.status,
      seo: {
        ...(form.seoTitle.trim() ? { title: form.seoTitle.trim() } : {}),
        ...(form.seoDescription.trim() ? { description: form.seoDescription.trim() } : {}),
      },
    };
    const res = editing
      ? await adminApi(`/admin/pages/${editing._id}`, { method: "PATCH", token, body: payload })
      : await adminApi("/admin/pages", { method: "POST", token, body: payload });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to save page." });
      return;
    }
    setModalOpen(false);
    setFeedback({ type: "ok", text: editing ? "Page updated." : "Page created." });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content / CMS"
        title="Content Pages"
        description="Backend requires seo.title and seo.description before a page can be published."
        actions={
          <button type="button" onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" /> New Page
          </button>
        }
      />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><LoadingSkeleton rows={4} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No CMS pages yet" description="Create e.g. slug 'brand-story' to populate the homepage editorial section." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8E0]">
                {items.map((p) => (
                  <tr key={p._id} className="hover:bg-[#FFFBF7]">
                    <td className="px-4 py-3 font-semibold text-[#141414]">{p.title}</td>
                    <td className="px-4 py-3 font-mono text-stone-500">{p.slug}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-stone-500">{formatDateTime(p.updatedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => openEdit(p)} className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={modalOpen} title={editing ? `Edit ${editing.title}` : "New Content Page"} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" required><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Slug" required><input required pattern="^[a-z0-9\-]+$" className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} /></Field>
          </div>
          <Field label="Content"><textarea rows={5} className={inputCls} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
          <Field label="Status">
            <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PageRow["status"] })}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SEO Title" hint="Required to publish"><input maxLength={70} className={inputCls} value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} /></Field>
            <Field label="SEO Description" hint="Required to publish"><input maxLength={170} className={inputCls} value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? "Saving..." : "Save Page"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
