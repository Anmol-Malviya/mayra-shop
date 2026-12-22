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

interface BannerRow {
  _id: string;
  title: string;
  imageUrl: string;
  altText: string;
  destinationUrl?: string;
  placement: string;
  displayOrder: number;
  isActive: boolean;
}

export default function AdminBannersPage() {
  const { getToken } = useAuth();
  const [items, setItems] = useState<BannerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BannerRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    imageUrl: "",
    altText: "",
    destinationUrl: "",
    placement: "home_promo",
    displayOrder: 0,
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const res = await adminApi<BannerRow[]>("/admin/banners", { token });
    if (!res.ok) setError(res.error ?? "Failed to load banners.");
    else setItems(res.data ?? []);
    setLoading(false);
  }, [getToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", imageUrl: "", altText: "", destinationUrl: "", placement: "home_promo", displayOrder: 0, isActive: true });
    setModalOpen(true);
  };

  const openEdit = (b: BannerRow) => {
    setEditing(b);
    setForm({
      title: b.title,
      imageUrl: b.imageUrl,
      altText: b.altText,
      destinationUrl: b.destinationUrl ?? "",
      placement: b.placement,
      displayOrder: b.displayOrder,
      isActive: b.isActive,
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
      imageUrl: form.imageUrl.trim(),
      altText: form.altText.trim(),
      ...(form.destinationUrl.trim() ? { destinationUrl: form.destinationUrl.trim() } : { destinationUrl: editing ? null : undefined }),
      placement: form.placement.trim(),
      displayOrder: Number(form.displayOrder),
      isActive: form.isActive,
    };
    const res = editing
      ? await adminApi(`/admin/banners/${editing._id}`, { method: "PATCH", token, body: payload })
      : await adminApi("/admin/banners", { method: "POST", token, body: payload });
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to save banner." });
      return;
    }
    setModalOpen(false);
    setFeedback({ type: "ok", text: editing ? "Banner updated." : "Banner created." });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content / CMS"
        title="Banners"
        description="Manage homepage promotional banners displayed by the live storefront."
        actions={
          <button type="button" onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" /> New Banner
          </button>
        }
      />
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No banners configured" description="Add a banner with placement 'home_promo' to show promotions on the homepage." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b) => (
            <Card key={b._id} className="overflow-hidden">
              <div className="aspect-[16/9] w-full bg-[#FAF6F1]">
                <img src={b.imageUrl} alt={b.altText} className="h-full w-full object-cover" />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#141414]">{b.title}</h2>
                  <StatusBadge status={b.isActive ? "active" : "inactive"} />
                </div>
                <p className="mt-1 font-mono text-[11px] text-stone-400">
                  {b.placement} · Order {b.displayOrder}
                </p>
                <div className="mt-3 flex justify-end">
                  <button type="button" onClick={() => openEdit(b)} className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? `Edit ${editing.title}` : "New Banner"} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Title" required><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="space-y-2">
            <Field label="Image URL" required><input required type="url" className={inputCls} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /></Field>
            <CloudinaryUploader
              folder="mayra-ethnic/banners"
              label="Upload Banner Image"
              onUploaded={({ url }) => setForm((f) => ({ ...f, imageUrl: url }))}
              onError={(msg) => setFeedback({ type: "err", text: msg })}
            />
          </div>
          <Field label="Alt Text" required><input required className={inputCls} value={form.altText} onChange={(e) => setForm({ ...form, altText: e.target.value })} /></Field>
          <Field label="Destination URL"><input className={inputCls} value={form.destinationUrl} onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })} placeholder="/shop?collection=royal-wedding" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Placement"><input className={inputCls} value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })} /></Field>
            <Field label="Display Order"><input type="number" className={inputCls} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" className="accent-mayra-orange" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? "Saving..." : "Save Banner"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
