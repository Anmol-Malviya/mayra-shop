"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { AlertTriangle, ArrowLeft, CheckCircle2, Edit3 } from "lucide-react";
import { adminApi } from "@/components/admin/adminApi";
import { Card, ErrorBanner, LoadingSkeleton, PageHeader, btnSecondaryCls } from "@/components/admin/AdminUI";

interface SeoItem {
  _id: string;
  name?: string;
  title?: string;
  slug: string;
  seo?: { title?: string; description?: string; canonicalUrl?: string };
}

export default function DeveloperSeoPage() {
  const { getToken } = useAuth();
  const [products, setProducts] = useState<SeoItem[]>([]);
  const [pages, setPages] = useState<SeoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const [pRes, pgRes] = await Promise.all([
      adminApi<SeoItem[]>("/admin/products?limit=50", { token }),
      adminApi<SeoItem[]>("/admin/pages", { token }),
    ]);
    if (!pRes.ok) setError(pRes.error ?? "Failed to load SEO metadata.");
    else setProducts(pRes.data ?? []);
    if (pgRes.ok) setPages(pgRes.data ?? []);
    setLoading(false);
  }, [getToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const checkBadge = (item: SeoItem) => {
    const ok = Boolean(item.seo?.title?.trim() && item.seo?.description?.trim());
    return ok ? (
      <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Complete</span>
    ) : (
      <span className="inline-flex items-center gap-1 text-amber-700"><AlertTriangle className="h-3.5 w-3.5" /> Missing SEO</span>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF6F1] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link
          href="/developer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500 transition hover:text-mayra-orange"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Developer Panel
        </Link>

        <PageHeader
          eyebrow="Developer Panel"
          title="SEO Overview"
          description="Audit meta titles and descriptions across products and CMS pages."
        />
        {error && <ErrorBanner message={error} onRetry={() => void load()} />}
        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : (
          <div className="space-y-6">
            <Card className="overflow-hidden">
              <div className="border-b border-[#EAE1D8] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[#141414]">Product SEO ({products.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-4 py-2.5">Product</th>
                      <th className="px-4 py-2.5">Meta Title</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E8E0]">
                    {products.map((p) => (
                      <tr key={p._id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#141414]">{p.name}</p>
                          <p className="font-mono text-[11px] text-stone-400">/shop/{p.slug}</p>
                        </td>
                        <td className="max-w-[240px] truncate px-4 py-3 text-stone-600">{p.seo?.title || "—"}</td>
                        <td className="px-4 py-3">{checkBadge(p)}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/admin/products/${p._id}`} className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-[#EAE1D8] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[#141414]">CMS Page SEO ({pages.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-4 py-2.5">Page</th>
                      <th className="px-4 py-2.5">Meta Title</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E8E0]">
                    {pages.map((p) => (
                      <tr key={p._id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#141414]">{p.title}</p>
                          <p className="font-mono text-[11px] text-stone-400">/{p.slug}</p>
                        </td>
                        <td className="max-w-[240px] truncate px-4 py-3 text-stone-600">{p.seo?.title || "—"}</td>
                        <td className="px-4 py-3">{checkBadge(p)}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href="/admin/pages" className={`${btnSecondaryCls} px-2.5 py-1 text-[11px]`}>
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {pages.length === 0 && (
                      <tr><td colSpan={4} className="px-4 py-6 text-center text-stone-400">No CMS pages created yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
