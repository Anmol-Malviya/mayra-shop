import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { CartModel, type ICart } from "../cart/cart.model.js";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { resolveOrderVariant } from "../orders/idempotency.model.js";
import {
  calculateOrderTotalsMinor,
  fromMinorUnits,
  indianPincodeRegex,
  toMinorUnits,
  validateCouponDiscountMinor,
} from "../orders/pricing.js";
import { CouponModel, type ICoupon } from "../coupons/coupon.model.js";
import { CouponRedemptionModel } from "../coupons/couponRedemption.model.js";
import { isCouponEligibleForProducts } from "../coupons/coupon.routes.js";

export const checkoutRouter = Router();

const quoteSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"),
          variantSku: z.string().min(1).max(64),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .optional(),
    couponCode: z.string().trim().toUpperCase().max(40).optional(),
    pincode: z.string().trim().optional(),
    shippingAddress: z
      .object({
        pincode: z.string().trim(),
        city: z.string().trim().max(100).optional(),
        state: z.string().trim().max(100).optional(),
        country: z.string().trim().max(10).default("IN"),
      })
      .optional(),
  }),
});

interface QuoteItemError {
  productId: string;
  variantSku: string;
  code: string;
  message: string;
  availableStock?: number;
}

checkoutRouter.use(requireAuth);

/**
 * Pure read-only checkout quote endpoint.
 * Never reserves stock, never creates an order, and never creates an idempotency record.
 */
checkoutRouter.post("/quote", validate(quoteSchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;

    let requestedItems: Array<{ productId: string; variantSku: string; quantity: number }> =
      req.body.items ?? [];

    if (requestedItems.length === 0) {
      const cart = await CartModel.findOne({ userId: authUser.userId }).lean<ICart | null>();
      if (!cart || !cart.items.length) {
        throw new ApiError(400, "EMPTY_CART", "No items provided and cart is empty.");
      }
      requestedItems = cart.items.map((item) => ({
        productId: String(item.productId),
        variantSku: item.variantSku,
        quantity: item.quantity,
      }));
    }

    const itemErrors: QuoteItemError[] = [];
    const validLineItems: Array<{
      productId: string;
      variantSku: string;
      name: string;
      categorySlug: string;
      size: string;
      color: string;
      quantity: number;
      unitPrice: number;
      unitPriceMinor: number;
      lineTotalMinor: number;
      taxRate: number;
      availableStock: number;
      valid: true;
    }> = [];

    for (const item of requestedItems) {
      const product = await ProductModel.findOne({
        _id: item.productId,
        status: "published",
      }).lean<IProduct | null>();

      if (!product) {
        itemErrors.push({
          productId: item.productId,
          variantSku: item.variantSku,
          code: "PRODUCT_UNAVAILABLE",
          message: `Product ${item.productId} is not published or does not exist.`,
        });
        continue;
      }

      const resolved = resolveOrderVariant(product.variants, item.variantSku);
      if (!resolved.ok) {
        itemErrors.push({
          productId: item.productId,
          variantSku: item.variantSku,
          code: resolved.code,
          message: resolved.message,
        });
        continue;
      }

      const variant = resolved.variant;
      const availableStock = variant
        ? Math.max(0, variant.stock - variant.reservedQuantity)
        : Math.max(0, product.stock - product.reservedQuantity);

      if (availableStock < item.quantity) {
        itemErrors.push({
          productId: item.productId,
          variantSku: item.variantSku,
          code: "INSUFFICIENT_STOCK",
          message: `Only ${availableStock} unit(s) available for SKU '${item.variantSku}'.`,
          availableStock,
        });
        continue;
      }

      const unitPriceMinor =
        variant?.priceOverrideMinor ??
        product.salePriceMinor ??
        product.basePriceMinor ??
        toMinorUnits(variant?.priceOverride ?? product.salePrice ?? product.basePrice);

      validLineItems.push({
        productId: String(product._id),
        variantSku: item.variantSku,
        name: product.name,
        categorySlug: product.categorySlug,
        size: variant?.size ?? "",
        color: variant?.color ?? "",
        quantity: item.quantity,
        unitPrice: fromMinorUnits(unitPriceMinor),
        unitPriceMinor,
        lineTotalMinor: unitPriceMinor * item.quantity,
        taxRate: product.taxRate ?? 12,
        availableStock,
        valid: true,
      });
    }

    const subtotalMinorPreview = validLineItems.reduce((sum, l) => sum + l.lineTotalMinor, 0);
    let discountMinor = 0;
    let couponResult: {
      code: string;
      applied: boolean;
      reason?: string;
      discountMinor: number;
      discountAmount: number;
      stackable?: boolean;
    } | null = null;

    if (req.body.couponCode) {
      const code = (req.body.couponCode as string).trim().toUpperCase();
      const coupon = await CouponModel.findOne({ code }).lean<ICoupon | null>();
      const now = new Date();
      const productRefs = validLineItems.map((l) => ({
        id: l.productId,
        categorySlug: l.categorySlug,
      }));

      if (!coupon || !coupon.isActive) {
        couponResult = { code, applied: false, reason: "COUPON_INVALID", discountMinor: 0, discountAmount: 0 };
      } else if (coupon.validFrom && now < coupon.validFrom) {
        couponResult = { code, applied: false, reason: "COUPON_NOT_STARTED", discountMinor: 0, discountAmount: 0 };
      } else if (coupon.validUntil && now > coupon.validUntil) {
        couponResult = { code, applied: false, reason: "COUPON_EXPIRED", discountMinor: 0, discountAmount: 0 };
      } else if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
        couponResult = { code, applied: false, reason: "COUPON_EXHAUSTED", discountMinor: 0, discountAmount: 0 };
      } else if (
        coupon.perUserLimit !== undefined &&
        (await CouponRedemptionModel.countDocuments({
          couponId: coupon._id,
          userId: authUser.userId,
          status: "redeemed",
        })) >= coupon.perUserLimit
      ) {
        couponResult = {
          code,
          applied: false,
          reason: "COUPON_USER_LIMIT_REACHED",
          discountMinor: 0,
          discountAmount: 0,
        };
      } else if (!isCouponEligibleForProducts(coupon, productRefs)) {
        couponResult = { code, applied: false, reason: "COUPON_NOT_ELIGIBLE", discountMinor: 0, discountAmount: 0 };
      } else {
        const computed = validateCouponDiscountMinor(coupon, subtotalMinorPreview, now);
        if (computed <= 0) {
          couponResult = {
            code,
            applied: false,
            reason: "COUPON_MIN_ORDER_NOT_MET",
            discountMinor: 0,
            discountAmount: 0,
          };
        } else {
          discountMinor = computed;
          couponResult = {
            code,
            applied: true,
            discountMinor,
            discountAmount: fromMinorUnits(discountMinor),
            stackable: coupon.stackable ?? false,
          };
        }
      }
    }

    const pincodeToCheck = (req.body.pincode ?? req.body.shippingAddress?.pincode)?.trim();
    const serviceability = pincodeToCheck
      ? {
          pincode: pincodeToCheck,
          serviceable: indianPincodeRegex.test(pincodeToCheck),
          reason: indianPincodeRegex.test(pincodeToCheck) ? undefined : "INVALID_PINCODE",
        }
      : null;

    const shippingCostMinor = 0;
    const summaryMinor = calculateOrderTotalsMinor(
      validLineItems.map((l) => ({
        unitPriceMinor: l.unitPriceMinor,
        quantity: l.quantity,
        taxRate: l.taxRate,
      })),
      discountMinor,
      shippingCostMinor,
    );

    const canCheckout =
      itemErrors.length === 0 &&
      validLineItems.length > 0 &&
      (serviceability === null || serviceability.serviceable);

    sendSuccess(res, {
      canCheckout,
      currency: "INR",
      subtotal: fromMinorUnits(summaryMinor.subtotalMinor),
      subtotalMinor: summaryMinor.subtotalMinor,
      discount: fromMinorUnits(summaryMinor.discountMinor),
      discountMinor: summaryMinor.discountMinor,
      taxableAmount: fromMinorUnits(summaryMinor.taxableAmountMinor),
      taxableAmountMinor: summaryMinor.taxableAmountMinor,
      taxAmount: fromMinorUnits(summaryMinor.taxAmountMinor),
      taxAmountMinor: summaryMinor.taxAmountMinor,
      shippingCost: fromMinorUnits(summaryMinor.shippingCostMinor),
      shippingCostMinor: summaryMinor.shippingCostMinor,
      total: fromMinorUnits(summaryMinor.totalMinor),
      totalMinor: summaryMinor.totalMinor,
      items: validLineItems.map(({ categorySlug: _cat, ...rest }) => rest),
      errors: itemErrors,
      coupon: couponResult,
      serviceability,
    });
  } catch (err) {
    next(err);
  }
});
