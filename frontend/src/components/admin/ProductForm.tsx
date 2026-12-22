"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Plus, Trash2 } from "lucide-react";
import { adminApi } from "./adminApi";
import { Card, Field, ToastBanner, btnPrimaryCls, btnSecondaryCls, inputCls } from "./AdminUI";
import { CloudinaryUploader } from "./CloudinaryUploader";

export interface ProductFormVariant {
  sku: string;
  size: string;
  color: string;
  priceOverride?: number;
  stock: number;
  reservedQuantity: number;
  isActive: boolean;
}

export interface ProductFormImage {
  url: string;
  publicId?: string;
  alt: string;
  isPrimary?: boolean;
  displayOrder?: number;
}

export interface ProductFormData {
  _id?: string;
  name: string;
  slug: string;
  brand: string;
  description: string;
  shortDescription?: string;
  sku: string;
  categorySlug: string;
  collectionSlugs: string[];
  images: ProductFormImage[];
  basePrice: number;
  salePrice?: number;
  variants: ProductFormVariant[];
  sizes: string[];
  colors: string[];
  fabric?: string;
  careInstructions?: string;
  highlights: string[];
  stock: number;
  status: "draft" | "published" | "archived";
  featured: boolean;
  isNewArrival: boolean;
  isBestseller: boolean;
  taxRate: number;
  tags: string[];
  seo?: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    noIndex?: boolean;
  };
}

const EMPTY_PRODUCT: ProductFormData = {
  name: "",
  slug: "",
  brand: "MAYRA ETHNIC",
  description: "",
  shortDescription: "",
  sku: "",
  categorySlug: "",
  collectionSlugs: [],
  images: [],
  basePrice: 0,
  salePrice: undefined,
  variants: [],
  sizes: [],
  colors: [],
  fabric: "",
  careInstructions: "",
  highlights: [],
  stock: 0,
  status: "draft",
  featured: false,
  isNewArrival: false,
  isBestseller: false,
  taxRate: 12,
  tags: [],
  seo: { title: "", description: "", canonicalUrl: "", noIndex: false },
};

function slugify(v: string): string {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function ProductForm({
  initial,
  mode,
}: {
  initial?: Partial<ProductFormData>;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const { getToken } = useAuth();
  const [form, setForm] = useState<ProductFormData>({
    ...EMPTY_PRODUCT,
    ...initial,
    seo: { ...EMPTY_PRODUCT.seo, ...(initial?.seo ?? {}) },
  });
  const [highlightsText, setHighlightsText] = useState((initial?.highlights ?? []).join("\n"));
  const [tagsText, setTagsText] = useState((initial?.tags ?? []).join(", "));
  const [collectionsText, setCollectionsText] = useState((initial?.collectionSlugs ?? []).join(", "));
  const [sizesText, setSizesText] = useState((initial?.sizes ?? []).join(", "));
  const [colorsText, setColorsText] = useState((initial?.colors ?? []).join(", "));
  const [newImgUrl, setNewImgUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const setField = <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const addImage = (url: string, publicId = "") => {
    const clean = url.trim();
    if (!clean) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          url: clean,
          publicId: publicId || undefined,
          alt: prev.name || "MAYRA ETHNIC garment",
          isPrimary: prev.images.length === 0,
          displayOrder: prev.images.length + 1,
        },
      ],
    }));
  };

  const setPrimaryImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({ ...img, isPrimary: i === idx })),
    }));
  };

  const addVariant = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          sku: `${prev.sku || "SKU"}-M`,
          size: "M",
          color: "Ivory",
          stock: 0,
          reservedQuantity: 0,
          isActive: true,
        },
      ],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      brand: form.brand.trim() || "MAYRA ETHNIC",
      description: form.description.trim(),
      shortDescription: form.shortDescription?.trim() || undefined,
      sku: form.sku.trim().toUpperCase(),
      categorySlug: form.categorySlug.trim().toLowerCase(),
      collectionSlugs: collectionsText
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
      images: form.images.map((img, i) => ({
        url: img.url,
        ...(img.publicId ? { publicId: img.publicId } : {}),
        alt: img.alt || form.name.trim(),
        isPrimary: Boolean(img.isPrimary),
        displayOrder: i + 1,
      })),
      basePrice: Number(form.basePrice),
      ...(form.salePrice !== undefined && form.salePrice > 0 ? { salePrice: Number(form.salePrice) } : {}),
      variants: form.variants.map((v) => ({
        sku: v.sku.trim(),
        size: v.size.trim(),
        color: v.color.trim(),
        ...(v.priceOverride !== undefined && v.priceOverride > 0 ? { priceOverride: Number(v.priceOverride) } : {}),
        stock: Number(v.stock),
        reservedQuantity: Number(v.reservedQuantity ?? 0),
        isActive: Boolean(v.isActive),
      })),
      sizes: sizesText.split(",").map((s) => s.trim()).filter(Boolean),
      colors: colorsText.split(",").map((s) => s.trim()).filter(Boolean),
      fabric: form.fabric?.trim() || undefined,
      careInstructions: form.careInstructions?.trim() || undefined,
      highlights: highlightsText.split("\n").map((s) => s.trim()).filter(Boolean),
      stock: Number(form.stock),
      status: form.status,
      featured: Boolean(form.featured),
      isNewArrival: Boolean(form.isNewArrival),
      isBestseller: Boolean(form.isBestseller),
      taxRate: Number(form.taxRate),
      tags: tagsText.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
      seo: {
        ...(form.seo?.title?.trim() ? { title: form.seo.title.trim() } : {}),
        ...(form.seo?.description?.trim() ? { description: form.seo.description.trim() } : {}),
        ...(form.seo?.canonicalUrl?.trim() ? { canonicalUrl: form.seo.canonicalUrl.trim() } : {}),
        noIndex: Boolean(form.seo?.noIndex),
      },
    };

    const token = await getToken();
    const res =
      mode === "create"
        ? await adminApi<{ _id: string }>("/admin/products", {
            method: "POST",
            token,
            body: payload,
          })
        : await adminApi<{ _id: string }>(`/admin/products/${initial?._id}`, {
            method: "PATCH",
            token,
            body: payload,
          });

    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "Failed to save product." });
      return;
    }

    setFeedback({
      type: "ok",
      text: mode === "create" ? "Product created successfully." : "Product updated successfully.",
    });

    if (mode === "create" && res.data?._id) {
      router.push(`/admin/products/${res.data._id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-4 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#141414]">
              Core Details
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Product Name" required>
                <input
                  required
                  className={inputCls}
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: mode === "create" && !prev.slug ? slugify(nextName) : prev.slug,
                    }));
                  }}
                  placeholder="Ivory Royal Crest Sherwani"
                />
              </Field>
              <Field label="Slug" required hint="Lowercase URL segment (a-z, 0-9, -)">
                <input
                  required
                  pattern="^[a-z0-9-]+$"
                  className={inputCls}
                  value={form.slug}
                  onChange={(e) => setField("slug", e.target.value.toLowerCase())}
                  placeholder="ivory-royal-crest-sherwani"
                />
              </Field>
              <Field label="Primary SKU" required>
                <input
                  required
                  className={inputCls}
                  value={form.sku}
                  onChange={(e) => setField("sku", e.target.value.toUpperCase())}
                  placeholder="MYR-SHW-004"
                />
              </Field>
              <Field label="Category Slug" required>
                <input
                  required
                  className={inputCls}
                  value={form.categorySlug}
                  onChange={(e) => setField("categorySlug", e.target.value.toLowerCase())}
                  placeholder="sherwanis"
                />
              </Field>
            </div>

            <div className="mt-4 space-y-4">
              <Field label="Short Description">
                <input
                  className={inputCls}
                  maxLength={300}
                  value={form.shortDescription ?? ""}
                  onChange={(e) => setField("shortDescription", e.target.value)}
                />
              </Field>
              <Field label="Full Description" required>
                <textarea
                  required
                  rows={4}
                  className={inputCls}
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Fabric">
                  <input
                    className={inputCls}
                    value={form.fabric ?? ""}
                    onChange={(e) => setField("fabric", e.target.value)}
                  />
                </Field>
                <Field label="Care Instructions">
                  <input
                    className={inputCls}
                    value={form.careInstructions ?? ""}
                    onChange={(e) => setField("careInstructions", e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Highlights" hint="One highlight per line">
                <textarea
                  rows={3}
                  className={inputCls}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                />
              </Field>
            </div>
          </Card>

          <Card className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#141414]">
                  Media Gallery
                </h2>
                <p className="text-xs text-stone-500">Signed Cloudinary upload or HTTPS image URL</p>
              </div>
              <CloudinaryUploader
                folder="mayra-ethnic/products"
                onUploaded={({ url, publicId }) => {
                  addImage(url, publicId);
                  setFeedback({ type: "ok", text: "Image uploaded to Cloudinary." });
                }}
                onError={(msg) => setFeedback({ type: "err", text: msg })}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2 sm:flex-nowrap">
              <input
                type="url"
                placeholder="https://res.cloudinary.com/..."
                value={newImgUrl}
                onChange={(e) => setNewImgUrl(e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                className={btnSecondaryCls}
                onClick={() => {
                  addImage(newImgUrl);
                  setNewImgUrl("");
                }}
              >
                <Plus className="h-4 w-4" />
                Add URL
              </button>
            </div>

            {form.images.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {form.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className={`overflow-hidden rounded-xl border p-2 ${
                      img.isPrimary ? "border-mayra-orange bg-[#FFF8F2]" : "border-[#EAE1D8]"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt}
                      className="aspect-[3/4] w-full rounded-lg object-cover object-top"
                    />
                    <input
                      className="mt-2 w-full rounded border border-[#E2D8CE] px-2 py-1 text-xs"
                      value={img.alt}
                      placeholder="Alt text"
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.map((item, i) =>
                            i === idx ? { ...item, alt: e.target.value } : item,
                          ),
                        }))
                      }
                    />
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(idx)}
                        className={`font-medium ${
                          img.isPrimary ? "text-mayra-orange" : "text-stone-500 hover:text-[#141414]"
                        }`}
                      >
                        {img.isPrimary ? "Primary" : "Set Primary"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#141414]">
                  Variants ({form.variants.length})
                </h2>
                <p className="text-xs text-stone-500">
                  Manage SKUs, sizes, colors, and overrides. Use Inventory for audited stock adjustments.
                </p>
              </div>
              <button type="button" onClick={addVariant} className={btnSecondaryCls}>
                <Plus className="h-4 w-4" />
                Add Variant
              </button>
            </div>

            {form.variants.length > 0 && (
              <div className="mt-4 space-y-3">
                {form.variants.map((v, idx) => (
                  <div
                    key={idx}
                    className="grid gap-3 rounded-xl border border-[#EAE1D8] bg-[#FFFBF7] p-3 sm:grid-cols-6"
                  >
                    <input
                      className={`${inputCls} sm:col-span-2`}
                      placeholder="Variant SKU"
                      value={v.sku}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, sku: e.target.value } : item,
                          ),
                        }))
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="Size"
                      value={v.size}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, size: e.target.value } : item,
                          ),
                        }))
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="Color"
                      value={v.color}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, color: e.target.value } : item,
                          ),
                        }))
                      }
                    />
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, stock: Number(e.target.value) } : item,
                          ),
                        }))
                      }
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-stone-600">
                        <input
                          type="checkbox"
                          className="accent-mayra-orange"
                          checked={v.isActive}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((item, i) =>
                                i === idx ? { ...item, isActive: e.target.checked } : item,
                              ),
                            }))
                          }
                        />
                        Active
                      </label>
                      <button
                        type="button"
                        aria-label="Remove variant"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.filter((_, i) => i !== idx),
                          }))
                        }
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#141414]">
              SEO Metadata
            </h2>
            <div className="mt-4 space-y-3">
              <Field label="SEO Title" hint="Max 70 characters">
                <input
                  maxLength={70}
                  className={inputCls}
                  value={form.seo?.title ?? ""}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, seo: { ...prev.seo, title: e.target.value } }))
                  }
                />
              </Field>
              <Field label="Meta Description" hint="Max 170 characters">
                <textarea
                  rows={2}
                  maxLength={170}
                  className={inputCls}
                  value={form.seo?.description ?? ""}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      seo: { ...prev.seo, description: e.target.value },
                    }))
                  }
                />
              </Field>
              <Field label="Canonical URL">
                <input
                  type="url"
                  className={inputCls}
                  value={form.seo?.canonicalUrl ?? ""}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      seo: { ...prev.seo, canonicalUrl: e.target.value },
                    }))
                  }
                />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Card className="p-4 sm:p-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#141414]">
              Publishing
            </h2>
            <div className="mt-4 space-y-3">
              <Field label="Status">
                <select
                  className={inputCls}
                  value={form.status}
                  onChange={(e) =>
                    setField("status", e.target.value as ProductFormData["status"])
                  }
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </Field>
              <div className="space-y-2 pt-1 text-sm text-stone-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="accent-mayra-orange"
                    checked={form.featured}
                    onChange={(e) => setField("featured", e.target.checked)}
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="accent-mayra-orange"
                    checked={form.isNewArrival}
                    onChange={(e) => setField("isNewArrival", e.target.checked)}
                  />
                  New Arrival
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="accent-mayra-orange"
                    checked={form.isBestseller}
                    onChange={(e) => setField("isBestseller", e.target.checked)}
                  />
                  Bestseller
                </label>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#141414]">
              Pricing &amp; Stock (INR)
            </h2>
            <div className="mt-4 space-y-3">
              <Field label="Base Price (₹)" required>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputCls}
                  value={form.basePrice}
                  onChange={(e) => setField("basePrice", Number(e.target.value))}
                />
              </Field>
              <Field label="Sale Price (₹)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputCls}
                  value={form.salePrice ?? ""}
                  onChange={(e) =>
                    setField("salePrice", e.target.value ? Number(e.target.value) : undefined)
                  }
                />
              </Field>
              <Field label="GST / Tax Rate (%)" hint="0–28%; subject to advisor approval (BD-005)">
                <input
                  type="number"
                  min={0}
                  max={28}
                  className={inputCls}
                  value={form.taxRate}
                  onChange={(e) => setField("taxRate", Number(e.target.value))}
                />
              </Field>
              <Field label="Base Stock (when no variants)">
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={form.stock}
                  onChange={(e) => setField("stock", Number(e.target.value))}
                />
              </Field>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#141414]">
              Taxonomy
            </h2>
            <div className="mt-4 space-y-3">
              <Field label="Collection Slugs" hint="Comma-separated">
                <input
                  className={inputCls}
                  value={collectionsText}
                  onChange={(e) => setCollectionsText(e.target.value)}
                  placeholder="royal-wedding, festive-edit"
                />
              </Field>
              <Field label="Sizes" hint="Comma-separated">
                <input
                  className={inputCls}
                  value={sizesText}
                  onChange={(e) => setSizesText(e.target.value)}
                  placeholder="S, M, L, XL"
                />
              </Field>
              <Field label="Colors" hint="Comma-separated">
                <input
                  className={inputCls}
                  value={colorsText}
                  onChange={(e) => setColorsText(e.target.value)}
                  placeholder="Ivory, Maroon"
                />
              </Field>
              <Field label="Tags" hint="Comma-separated">
                <input
                  className={inputCls}
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </Field>
            </div>
          </Card>

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className={`${btnPrimaryCls} flex-1`}>
              {saving ? "Saving..." : mode === "create" ? "Create Product" : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/admin/products")}
              className={btnSecondaryCls}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
