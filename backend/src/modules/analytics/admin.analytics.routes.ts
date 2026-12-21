import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { fromMinorUnits } from "../orders/pricing.js";
import { OrderModel, type IOrder } from "../orders/order.model.js";
import { PaymentModel } from "../payments/payment.model.js";
import { RefundModel } from "../payments/refund.model.js";
import { ProductModel, type IProduct } from "../products/product.model.js";

export const adminAnalyticsRouter = Router();

const dateRangeQuerySchema = z.object({
  preset: z.enum(["today", "yesterday", "7d", "30d", "custom"]).default("30d"),
  from: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  to: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
});

const salesQuerySchema = dateRangeQuerySchema.extend({
  groupBy: z.enum(["day", "week"]).default("day"),
});

const productsQuerySchema = dateRangeQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
}

function endOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999),
  );
}

function resolveDateRange(params: {
  preset: "today" | "yesterday" | "7d" | "30d" | "custom";
  from?: string;
  to?: string;
}): { from: Date; to: Date; preset: string } {
  const now = new Date();
  if (params.preset === "today") {
    return { from: startOfUtcDay(now), to: endOfUtcDay(now), preset: "today" };
  }
  if (params.preset === "yesterday") {
    const y = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    return { from: startOfUtcDay(y), to: endOfUtcDay(y), preset: "yesterday" };
  }
  if (params.preset === "7d") {
    const start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    return { from: startOfUtcDay(start), to: endOfUtcDay(now), preset: "7d" };
  }
  if (params.preset === "custom") {
    if (!params.from || !params.to) {
      throw new ApiError(400, "INVALID_DATE_RANGE", "Custom preset requires both 'from' and 'to' dates.");
    }
    const from = new Date(params.from);
    const to = new Date(params.to);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      throw new ApiError(400, "INVALID_DATE_RANGE", "Invalid 'from' or 'to' date bounds.");
    }
    return { from, to, preset: "custom" };
  }
  const start = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
  return { from: startOfUtcDay(start), to: endOfUtcDay(now), preset: "30d" };
}

function formatUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatUtcWeek(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function collectInventoryCounts(products: IProduct[]) {
  const lowStockSkus: Array<{
    productId: string;
    productName: string;
    variantSku: string;
    available: number;
    lowStockThreshold: number;
  }> = [];
  const outOfStockSkus: Array<{
    productId: string;
    productName: string;
    variantSku: string;
  }> = [];

  for (const p of products) {
    const threshold = p.lowStockThreshold ?? 5;
    if (Array.isArray(p.variants) && p.variants.length > 0) {
      for (const v of p.variants) {
        const available = Math.max(0, v.stock - v.reservedQuantity);
        if (available === 0) {
          outOfStockSkus.push({
            productId: String(p._id),
            productName: p.name,
            variantSku: v.sku,
          });
        } else if (available <= threshold) {
          lowStockSkus.push({
            productId: String(p._id),
            productName: p.name,
            variantSku: v.sku,
            available,
            lowStockThreshold: threshold,
          });
        }
      }
    } else {
      const available = Math.max(0, p.stock - p.reservedQuantity);
      if (available === 0) {
        outOfStockSkus.push({
          productId: String(p._id),
          productName: p.name,
          variantSku: p.sku,
        });
      } else if (available <= threshold) {
        lowStockSkus.push({
          productId: String(p._id),
          productName: p.name,
          variantSku: p.sku,
          available,
          lowStockThreshold: threshold,
        });
      }
    }
  }

  return { lowStockSkus, outOfStockSkus };
}

adminAnalyticsRouter.use(requireAuth, requirePermission("business.analytics.read"));

adminAnalyticsRouter.get("/overview", async (req, res, next) => {
  try {
    const parsed = dateRangeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const range = resolveDateRange(parsed.data);
    const dateFilter = { createdAt: { $gte: range.from, $lte: range.to } };

    const [orders, capturedPayments, processedRefunds, publishedProducts, recentOrders] =
      await Promise.all([
        OrderModel.find(dateFilter)
          .select("orderStatus paymentStatus total totalMinor currency createdAt")
          .lean<IOrder[]>(),
        PaymentModel.find({
          ...dateFilter,
          status: { $in: ["captured", "partially_refunded", "refunded"] },
        })
          .select("amountMinor createdAt")
          .lean<Array<{ amountMinor: number; createdAt: Date }>>(),
        RefundModel.find({
          ...dateFilter,
          status: "processed",
        })
          .select("amountMinor createdAt")
          .lean<Array<{ amountMinor: number; createdAt: Date }>>(),
        ProductModel.find({ status: "published" })
          .select("name sku stock reservedQuantity lowStockThreshold variants")
          .lean<IProduct[]>(),
        OrderModel.find(dateFilter)
          .select("orderNumber userId total totalMinor currency orderStatus paymentStatus createdAt")
          .sort({ createdAt: -1 })
          .limit(10)
          .lean(),
      ]);

    const statusCounts = { pending: 0, paid: 0, cancelled: 0 };
    for (const o of orders) {
      if (o.orderStatus === "CANCELLED") statusCounts.cancelled += 1;
      else if (o.orderStatus === "PENDING_PAYMENT") statusCounts.pending += 1;
      if (
        o.paymentStatus === "captured" ||
        o.paymentStatus === "partially_refunded" ||
        o.paymentStatus === "refunded"
      ) {
        statusCounts.paid += 1;
      }
    }

    const grossRevenueMinor = capturedPayments.reduce((s, p) => s + p.amountMinor, 0);
    const refundTotalMinor = processedRefunds.reduce((s, r) => s + r.amountMinor, 0);
    const verifiedRevenueMinor = Math.max(0, grossRevenueMinor - refundTotalMinor);

    const { lowStockSkus } = collectInventoryCounts(publishedProducts);

    const trendMap = new Map<string, { date: string; orders: number; revenueMinor: number }>();
    for (const o of orders) {
      const key = formatUtcDay(new Date(o.createdAt));
      const entry = trendMap.get(key) ?? { date: key, orders: 0, revenueMinor: 0 };
      entry.orders += 1;
      trendMap.set(key, entry);
    }
    for (const p of capturedPayments) {
      const key = formatUtcDay(new Date(p.createdAt));
      const entry = trendMap.get(key) ?? { date: key, orders: 0, revenueMinor: 0 };
      entry.revenueMinor += p.amountMinor;
      trendMap.set(key, entry);
    }
    for (const r of processedRefunds) {
      const key = formatUtcDay(new Date(r.createdAt));
      const entry = trendMap.get(key) ?? { date: key, orders: 0, revenueMinor: 0 };
      entry.revenueMinor = Math.max(0, entry.revenueMinor - r.amountMinor);
      trendMap.set(key, entry);
    }

    const dailySalesTrend = [...trendMap.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({ ...d, revenue: fromMinorUnits(d.revenueMinor) }));

    sendSuccess(res, {
      range: { preset: range.preset, from: range.from.toISOString(), to: range.to.toISOString() },
      currency: "INR",
      totalOrders: orders.length,
      verifiedRevenueMinor,
      verifiedRevenue: fromMinorUnits(verifiedRevenueMinor),
      refundTotalMinor,
      refundTotal: fromMinorUnits(refundTotalMinor),
      statusCounts,
      publishedProductCount: publishedProducts.length,
      lowStockSkuCount: lowStockSkus.length,
      recentOrders,
      dailySalesTrend,
    });
  } catch (err) {
    next(err);
  }
});

adminAnalyticsRouter.get("/sales", async (req, res, next) => {
  try {
    const parsed = salesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const range = resolveDateRange(parsed.data);
    const { groupBy } = parsed.data;
    const dateFilter = { createdAt: { $gte: range.from, $lte: range.to } };

    const [orders, capturedPayments, processedRefunds] = await Promise.all([
      OrderModel.find({
        ...dateFilter,
        orderStatus: { $ne: "CANCELLED" },
      })
        .select("createdAt")
        .lean<Array<{ createdAt: Date }>>(),
      PaymentModel.find({
        ...dateFilter,
        status: { $in: ["captured", "partially_refunded", "refunded"] },
      })
        .select("amountMinor createdAt")
        .lean<Array<{ amountMinor: number; createdAt: Date }>>(),
      RefundModel.find({ ...dateFilter, status: "processed" })
        .select("amountMinor createdAt")
        .lean<Array<{ amountMinor: number; createdAt: Date }>>(),
    ]);

    const bucketKey = (d: Date) => (groupBy === "week" ? formatUtcWeek(d) : formatUtcDay(d));
    const buckets = new Map<string, { period: string; orders: number; revenueMinor: number }>();

    for (const o of orders) {
      const k = bucketKey(new Date(o.createdAt));
      const b = buckets.get(k) ?? { period: k, orders: 0, revenueMinor: 0 };
      b.orders += 1;
      buckets.set(k, b);
    }
    for (const p of capturedPayments) {
      const k = bucketKey(new Date(p.createdAt));
      const b = buckets.get(k) ?? { period: k, orders: 0, revenueMinor: 0 };
      b.revenueMinor += p.amountMinor;
      buckets.set(k, b);
    }
    for (const r of processedRefunds) {
      const k = bucketKey(new Date(r.createdAt));
      const b = buckets.get(k) ?? { period: k, orders: 0, revenueMinor: 0 };
      b.revenueMinor = Math.max(0, b.revenueMinor - r.amountMinor);
      buckets.set(k, b);
    }

    const series = [...buckets.values()]
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((b) => {
        const aovMinor = b.orders > 0 ? Math.round(b.revenueMinor / b.orders) : 0;
        return {
          period: b.period,
          orders: b.orders,
          revenueMinor: b.revenueMinor,
          revenue: fromMinorUnits(b.revenueMinor),
          aovMinor,
          aov: fromMinorUnits(aovMinor),
        };
      });

    sendSuccess(res, {
      range: { preset: range.preset, from: range.from.toISOString(), to: range.to.toISOString() },
      groupBy,
      currency: "INR",
      series,
    });
  } catch (err) {
    next(err);
  }
});

adminAnalyticsRouter.get("/products", async (req, res, next) => {
  try {
    const parsed = productsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const range = resolveDateRange(parsed.data);
    const { limit } = parsed.data;

    const [orders, publishedProducts] = await Promise.all([
      OrderModel.find({
        createdAt: { $gte: range.from, $lte: range.to },
        orderStatus: { $ne: "CANCELLED" },
        paymentStatus: { $in: ["captured", "partially_refunded"] },
      })
        .select("items")
        .lean<Array<{ items: IOrder["items"] }>>(),
      ProductModel.find({ status: "published" })
        .select("name sku stock reservedQuantity lowStockThreshold variants")
        .lean<IProduct[]>(),
    ]);

    const skuSales = new Map<
      string,
      { variantSku: string; productId: string; name: string; unitsSold: number; revenueMinor: number }
    >();

    for (const o of orders) {
      for (const item of o.items) {
        const unitMinor = item.unitPriceMinor ?? Math.round(item.unitPrice * 100);
        const existing = skuSales.get(item.variantSku) ?? {
          variantSku: item.variantSku,
          productId: String(item.productId),
          name: item.name,
          unitsSold: 0,
          revenueMinor: 0,
        };
        existing.unitsSold += item.quantity;
        existing.revenueMinor += unitMinor * item.quantity;
        skuSales.set(item.variantSku, existing);
      }
    }

    const topSellingSkus = [...skuSales.values()]
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, limit)
      .map((s) => ({ ...s, revenue: fromMinorUnits(s.revenueMinor) }));

    const { lowStockSkus, outOfStockSkus } = collectInventoryCounts(publishedProducts);

    sendSuccess(res, {
      range: { preset: range.preset, from: range.from.toISOString(), to: range.to.toISOString() },
      currency: "INR",
      topSellingSkus,
      lowStockSkus: lowStockSkus.slice(0, limit),
      outOfStockSkus: outOfStockSkus.slice(0, limit),
    });
  } catch (err) {
    next(err);
  }
});
