"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  IndianRupee,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Undo2,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import { adminApi, buildQuery, formatDateTime, formatMinorInr } from "@/components/admin/adminApi";
import {
  Card,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/admin/AdminUI";
import { HorizontalMetricBars, SalesTrendChart } from "@/components/admin/AdminCharts";

type Preset = "today" | "yesterday" | "7d" | "30d" | "custom";

interface OverviewData {
  range: { preset: string; from: string; to: string };
  currency: string;
  totalOrders: number;
  verifiedRevenueMinor: number;
  verifiedRevenue: number;
  refundTotalMinor: number;
  refundTotal: number;
  statusCounts: { pending: number; paid: number; cancelled: number };
  publishedProductCount: number;
  lowStockSkuCount: number;
  recentOrders: Array<{
    _id: string;
    orderNumber: string;
    total: number;
    totalMinor?: number;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
  }>;
  dailySalesTrend: Array<{ date: string; orders: number; revenueMinor: number; revenue: number }>;
}

interface ProductsAnalyticsData {
  topSellingSkus: Array<{ variantSku: string; name: string; unitsSold: number; revenueMinor: number }>;
  lowStockSkus: Array<{
    productId: string;
    productName: string;
    variantSku: string;
    available: number;
    lowStockThreshold: number;
  }>;
  outOfStockSkus: Array<{ productId: string; productName: string; variantSku: string }>;
}

export default function AdminDashboardPage() {
  const { getToken } = useAuth();
  const [preset, setPreset] = useState<Preset>("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [prodStats, setProdStats] = useState<ProductsAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const load = useCallback(async () => {
    if (preset === "custom" && (!from || !to)) return;
    setLoading(true);
    setError(null);
    const token = await getToken();
    const qs = buildQuery({
      preset,
      from: preset === "custom" ? from : undefined,
      to: preset === "custom" ? to : undefined,
    });
    const [ovRes, prRes] = await Promise.all([
      adminApi<OverviewData>(`/admin/analytics/overview${qs}`, { token }),
      adminApi<ProductsAnalyticsData>(`/admin/analytics/products${qs}`, { token }),
    ]);
    if (!ovRes.ok || !ovRes.data) {
      setError(ovRes.error ?? "Failed to load dashboard overview.");
    } else {
      setOverview(ovRes.data);
      setLastUpdated(new Date().toISOString());
    }
    if (prRes.ok && prRes.data) setProdStats(prRes.data);
    setLoading(false);
  }, [from, getToken, preset, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const presets: Array<{ id: Preset; label: string }> = [
    { id: "today", label: "Today" },
    { id: "yesterday", label: "Yesterday" },
    { id: "7d", label: "7 Days" },
    { id: "30d", label: "30 Days" },
    { id: "custom", label: "Custom" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Business Administration"
        title="Executive Overview"
        description={
          lastUpdated
            ? `Authoritative server metrics · Last updated ${formatDateTime(lastUpdated)}`
            : "Live storefront metrics from verified orders, captured payments, and processed refunds."
        }
        actions={
          <>
            <button type="button" onClick={() => void load()} className={btnSecondaryCls}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link href="/admin/products/new" className={btnPrimaryCls}>
              <Plus className="h-4 w-4" />
              New Product
            </Link>
          </>
        }
      />

      {/* Date range filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#EAE1D8] bg-white p-1">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                preset === p.id
                  ? "bg-mayra-orange text-white"
                  : "text-stone-600 hover:bg-[#FFF3EB] hover:text-mayra-orange"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="From date"
              className={`${inputCls} w-auto`}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <span className="text-xs text-stone-400">to</span>
            <input
              type="date"
              aria-label="To date"
              className={`${inputCls} w-auto`}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading && !overview ? (
        <LoadingSkeleton rows={6} />
      ) : overview ? (
        <>
          {/* 8 SRS KPI Cards */}
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            <StatCard
              label="Verified Revenue"
              value={formatMinorInr(overview.verifiedRevenueMinor)}
              sublabel="Captured payments minus processed refunds"
              tone="accent"
              icon={<IndianRupee className="h-4 w-4" />}
            />
            <StatCard
              label="Total Orders"
              value={overview.totalOrders}
              sublabel={`Preset: ${overview.range.preset}`}
              icon={<ShoppingBag className="h-4 w-4" />}
            />
            <StatCard
              label="Paid Orders"
              value={overview.statusCounts.paid}
              sublabel="Captured / refunded payments"
              tone="success"
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            />
            <StatCard
              label="Pending Orders"
              value={overview.statusCounts.pending}
              sublabel="Awaiting payment confirmation"
              tone={overview.statusCounts.pending > 0 ? "warning" : "default"}
              icon={<Clock className="h-4 w-4 text-amber-600" />}
            />
            <StatCard
              label="Cancelled Orders"
              value={overview.statusCounts.cancelled}
              tone={overview.statusCounts.cancelled > 0 ? "danger" : "default"}
              icon={<XCircle className="h-4 w-4 text-red-500" />}
            />
            <StatCard
              label="Refunds Processed"
              value={formatMinorInr(overview.refundTotalMinor)}
              sublabel="Completed provider refunds"
              icon={<Undo2 className="h-4 w-4 text-stone-500" />}
            />
            <StatCard
              label="Published Products"
              value={overview.publishedProductCount}
              sublabel="Live on storefront"
              icon={<Package className="h-4 w-4" />}
            />
            <StatCard
              label="Low-Stock SKUs"
              value={overview.lowStockSkuCount}
              sublabel="At or below threshold"
              tone={overview.lowStockSkuCount > 0 ? "warning" : "default"}
              icon={<AlertTriangle className="h-4 w-4 text-amber-600" />}
            />
          </div>

          {/* Charts Row */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="p-4 sm:p-6 lg:col-span-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#141414]">Sales &amp; Order Trend</h2>
                  <p className="text-xs text-stone-500">Net verified revenue per UTC day</p>
                </div>
                <Link
                  href="/admin/analytics"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-mayra-orange hover:underline"
                >
                  Full Analytics <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <SalesTrendChart
                data={overview.dailySalesTrend.map((d) => ({
                  label: d.date,
                  revenue: d.revenue,
                  orders: d.orders,
                }))}
              />
            </Card>

            <Card className="p-4 sm:p-6 lg:col-span-4">
              <h2 className="text-sm font-semibold text-[#141414]">Order Breakdown</h2>
              <p className="mb-4 text-xs text-stone-500">Selected period status mix</p>
              <HorizontalMetricBars
                items={[
                  { label: "Paid", value: overview.statusCounts.paid },
                  { label: "Pending Payment", value: overview.statusCounts.pending },
                  { label: "Cancelled", value: overview.statusCounts.cancelled },
                ]}
              />
              <div className="mt-6 border-t border-[#EAE1D8] pt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">
                  Quick Actions
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                  <Link href="/admin/orders" className="rounded-lg border border-[#EAE1D8] px-3 py-2 text-center hover:border-mayra-orange/50 hover:text-mayra-orange">
                    Orders
                  </Link>
                  <Link href="/admin/inventory" className="rounded-lg border border-[#EAE1D8] px-3 py-2 text-center hover:border-mayra-orange/50 hover:text-mayra-orange">
                    Inventory
                  </Link>
                  <Link href="/admin/coupons" className="rounded-lg border border-[#EAE1D8] px-3 py-2 text-center hover:border-mayra-orange/50 hover:text-mayra-orange">
                    Coupons
                  </Link>
                  <Link href="/admin/returns" className="rounded-lg border border-[#EAE1D8] px-3 py-2 text-center hover:border-mayra-orange/50 hover:text-mayra-orange">
                    Returns
                  </Link>
                </div>
              </div>
            </Card>
          </div>

          {/* Recent Orders + Low-Stock Alerts */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="overflow-hidden lg:col-span-7">
              <div className="flex items-center justify-between gap-2 border-b border-[#EAE1D8] px-4 py-3.5 sm:px-5">
                <h2 className="text-sm font-semibold text-[#141414]">Recent Orders</h2>
                <Link href="/admin/orders" className="text-xs font-semibold text-mayra-orange hover:underline">
                  View all
                </Link>
              </div>
              {overview.recentOrders.length === 0 ? (
                <div className="p-5">
                  <EmptyState title="No orders in this range" description="Try expanding the date filter." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-xs">
                    <thead className="bg-[#FAF6F1] text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                      <tr>
                        <th className="px-4 py-2.5">Order</th>
                        <th className="px-4 py-2.5">Order Status</th>
                        <th className="px-4 py-2.5">Payment</th>
                        <th className="px-4 py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E8E0]">
                      {overview.recentOrders.map((o) => (
                        <tr key={o._id} className="hover:bg-[#FFFBF7]">
                          <td className="px-4 py-3">
                            <Link href={`/admin/orders/${o._id}`} className="font-semibold text-[#141414] hover:text-mayra-orange">
                              {o.orderNumber}
                            </Link>
                            <p className="text-[11px] text-stone-400">{formatDateTime(o.createdAt)}</p>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={o.orderStatus} />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={o.paymentStatus} />
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#141414]">
                            {o.totalMinor !== undefined
                              ? formatMinorInr(o.totalMinor)
                              : `₹${o.total.toLocaleString("en-IN")}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card className="overflow-hidden lg:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-[#EAE1D8] px-4 py-3.5 sm:px-5">
                <h2 className="text-sm font-semibold text-[#141414]">Low-Stock &amp; OOS Alerts</h2>
                <Link href="/admin/inventory?lowStock=true" className="text-xs font-semibold text-mayra-orange hover:underline">
                  Manage
                </Link>
              </div>
              <div className="divide-y divide-[#F0E8E0] p-1">
                {(!prodStats || (prodStats.lowStockSkus.length === 0 && prodStats.outOfStockSkus.length === 0)) ? (
                  <p className="px-4 py-8 text-center text-xs text-stone-500">
                    All published SKUs are comfortably stocked.
                  </p>
                ) : (
                  <>
                    {prodStats.outOfStockSkus.slice(0, 4).map((s) => (
                      <div key={`oos-${s.variantSku}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#141414]">{s.productName}</p>
                          <p className="font-mono text-[11px] text-stone-400">{s.variantSku}</p>
                        </div>
                        <span className="shrink-0 rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-red-700">
                          0 left
                        </span>
                      </div>
                    ))}
                    {prodStats.lowStockSkus.slice(0, 6).map((s) => (
                      <div key={`low-${s.variantSku}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#141414]">{s.productName}</p>
                          <p className="font-mono text-[11px] text-stone-400">{s.variantSku}</p>
                        </div>
                        <span className="shrink-0 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                          {s.available} left
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
