"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { RefreshCw } from "lucide-react";
import { adminApi, buildQuery, formatMinorInr } from "@/components/admin/adminApi";
import {
  Card,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  btnSecondaryCls,
} from "@/components/admin/AdminUI";
import { HorizontalMetricBars, SalesTrendChart } from "@/components/admin/AdminCharts";

interface SalesSeriesRes {
  groupBy: string;
  series: Array<{ period: string; orders: number; revenueMinor: number; revenue: number; aov: number }>;
}

interface ProductsRes {
  topSellingSkus: Array<{ variantSku: string; name: string; unitsSold: number; revenueMinor: number }>;
  lowStockSkus: Array<{ variantSku: string; productName: string; available: number }>;
  outOfStockSkus: Array<{ variantSku: string; productName: string }>;
}

export default function AdminAnalyticsPage() {
  const { getToken } = useAuth();
  const [preset, setPreset] = useState<"7d" | "30d" | "today" | "yesterday">("30d");
  const [groupBy, setGroupBy] = useState<"day" | "week">("day");
  const [sales, setSales] = useState<SalesSeriesRes | null>(null);
  const [products, setProducts] = useState<ProductsRes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = await getToken();
    const [sRes, pRes] = await Promise.all([
      adminApi<SalesSeriesRes>(`/admin/analytics/sales${buildQuery({ preset, groupBy })}`, { token }),
      adminApi<ProductsRes>(`/admin/analytics/products${buildQuery({ preset, limit: 15 })}`, { token }),
    ]);
    if (!sRes.ok) setError(sRes.error ?? "Failed to load sales analytics.");
    else setSales(sRes.data ?? null);
    if (pRes.ok) setProducts(pRes.data ?? null);
    setLoading(false);
  }, [getToken, groupBy, preset]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalOrders = sales?.series.reduce((s, r) => s + r.orders, 0) ?? 0;
  const totalRevMinor = sales?.series.reduce((s, r) => s + r.revenueMinor, 0) ?? 0;
  const avgAovMinor = totalOrders > 0 ? Math.round(totalRevMinor / totalOrders) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Business Analytics"
        description="Verified revenue, order volume, AOV, top-selling SKUs, and inventory alerts."
        actions={
          <button type="button" onClick={() => void load()} className={btnSecondaryCls}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-[#EAE1D8] bg-white p-1">
          {(["today", "yesterday", "7d", "30d"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase ${
                preset === p ? "bg-mayra-orange text-white" : "text-stone-600 hover:bg-[#FFF3EB]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-xl border border-[#EAE1D8] bg-white p-1">
          {(["day", "week"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroupBy(g)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                groupBy === g ? "bg-[#171412] text-white" : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              By {g}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && !sales ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Net Verified Revenue</p>
              <p className="mt-2 text-2xl font-semibold text-[#141414]">{formatMinorInr(totalRevMinor)}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Non-Cancelled Orders</p>
              <p className="mt-2 text-2xl font-semibold text-[#141414]">{totalOrders}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Average Order Value (AOV)</p>
              <p className="mt-2 text-2xl font-semibold text-[#141414]">{formatMinorInr(avgAovMinor)}</p>
            </Card>
          </div>

          <Card className="p-4 sm:p-6">
            <h2 className="mb-3 text-sm font-semibold text-[#141414]">Revenue Series ({groupBy})</h2>
            <SalesTrendChart
              data={(sales?.series ?? []).map((s) => ({
                label: s.period,
                revenue: s.revenue,
                orders: s.orders,
              }))}
            />
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-4 sm:p-6">
              <h2 className="mb-4 text-sm font-semibold text-[#141414]">Top-Selling SKUs</h2>
              <HorizontalMetricBars
                items={(products?.topSellingSkus ?? []).map((s) => ({
                  label: s.name,
                  sublabel: s.variantSku,
                  value: s.unitsSold,
                }))}
                formatValue={(v) => `${v} units`}
              />
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-[#EAE1D8] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[#141414]">Sales Table</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[380px] text-left text-xs">
                  <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-4 py-2.5">Period</th>
                      <th className="px-4 py-2.5 text-right">Orders</th>
                      <th className="px-4 py-2.5 text-right">Revenue</th>
                      <th className="px-4 py-2.5 text-right">AOV</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E8E0]">
                    {(sales?.series ?? []).map((row) => (
                      <tr key={row.period}>
                        <td className="px-4 py-2.5 font-medium">{row.period}</td>
                        <td className="px-4 py-2.5 text-right">{row.orders}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{formatMinorInr(row.revenueMinor)}</td>
                        <td className="px-4 py-2.5 text-right text-stone-500">₹{row.aov.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                    {(sales?.series?.length ?? 0) === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-stone-400">
                          No sales buckets for this period.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
