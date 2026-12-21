import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { CartModel, type ICart } from "../cart/cart.model.js";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { fromMinorUnits, toMinorUnits, validateCouponDiscountMinor } from "../orders/pricing.js";
import { CouponModel, type ICoupon } from "./coupon.model.js";
import { CouponRedemptionModel } from "./couponRedemption.model.js";

export const couponRouter = Router();

const validateCouponSchema = z.object({
  body: z.object({
    code: z.string().trim().min(1).max(40),
    items: z
      .array(
        z.object({
          productId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"),
          variantSku: z.string().min(1).max(64).optional(),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .optional(),
  }),
});

export function isCouponEligibleForProducts(
  coupon: Pick<ICoupon, "applicableCategoryIds" | "applicableProductIds">,
  products: Array<{ id: string; categorySlug: string }>,
): boolean {
  const hasCategoryFilter =
    Array.isArray(coupon.applicableCategoryIds) && coupon.applicableCategoryIds.length > 0;
  const hasProductFilter =
    Array.isArray(coupon.applicableProductIds) && coupon.applicableProductIds.length > 0;

  if (!hasCategoryFilter && !hasProductFilter) {
    return true;
  }

  return products.some((p) => {
    const matchCategory = hasCategoryFilter && coupon.applicableCategoryIds!.includes(p.categorySlug);
    const matchProduct = hasProductFilter && coupon.applicableProductIds!.includes(p.id);
    return matchCategory || matchProduct;
  });
}

couponRouter.use(requireAuth);

couponRouter.post("/validate", validate(validateCouponSchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const code = (req.body.code as string).trim().toUpperCase();

    const coupon = await CouponModel.findOne({ code }).lean<ICoupon | null>();
    if (!coupon || !coupon.isActive) {
      throw new ApiError(404, "COUPON_INVALID", "Coupon code is invalid or inactive.");
    }

    const now = new Date();
    if (coupon.validFrom && now < coupon.validFrom) {
      throw new ApiError(400, "COUPON_NOT_STARTED", "Coupon is not active yet.");
    }
    if (coupon.validUntil && now > coupon.validUntil) {
      throw new ApiError(400, "COUPON_EXPIRED", "Coupon has expired.");
    }
    if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
      throw new ApiError(409, "COUPON_EXHAUSTED", "Coupon usage limit has been reached.");
    }
    if (coupon.perUserLimit !== undefined) {
      const userRedemptions = await CouponRedemptionModel.countDocuments({
        couponId: coupon._id,
        userId: authUser.userId,
        status: "redeemed",
      });
      if (userRedemptions >= coupon.perUserLimit) {
        throw new ApiError(
          409,
          "COUPON_USER_LIMIT_REACHED",
          "You have reached the maximum usage limit for this coupon.",
        );
      }
    }

    // Resolve cart/items server-side — never trust client prices
    let requestedItems: Array<{ productId: string; variantSku?: string; quantity: number }> =
      req.body.items ?? [];

    if (requestedItems.length === 0) {
      const cart = await CartModel.findOne({ userId: authUser.userId }).lean<ICart | null>();
      if (!cart || !cart.items.length) {
        throw new ApiError(400, "EMPTY_CART", "Your cart is empty.");
      }
      requestedItems = cart.items.map((item) => ({
        productId: String(item.productId),
        variantSku: item.variantSku,
        quantity: item.quantity,
      }));
    }

    let subtotalMinor = 0;
    const productRefs: Array<{ id: string; categorySlug: string }> = [];

    for (const item of requestedItems) {
      const product = await ProductModel.findOne({
        _id: item.productId,
        status: "published",
      }).lean<IProduct | null>();
      if (!product) {
        throw new ApiError(404, "PRODUCT_NOT_FOUND", `Product ${item.productId} is unavailable.`);
      }
      const variant = item.variantSku
        ? product.variants?.find((v) => v.sku === item.variantSku)
        : undefined;
      const unitPriceMinor =
        variant?.priceOverrideMinor ??
        product.salePriceMinor ??
        product.basePriceMinor ??
        toMinorUnits(variant?.priceOverride ?? product.salePrice ?? product.basePrice);

      subtotalMinor += unitPriceMinor * item.quantity;
      productRefs.push({ id: String(product._id), categorySlug: product.categorySlug });
    }

    if (!isCouponEligibleForProducts(coupon, productRefs)) {
      throw new ApiError(
        400,
        "COUPON_NOT_ELIGIBLE",
        "This coupon does not apply to the items in your cart.",
      );
    }

    const minOrderMinor = coupon.minOrderValueMinor ?? toMinorUnits(coupon.minOrderValue);
    if (subtotalMinor < minOrderMinor) {
      throw new ApiError(
        400,
        "COUPON_MIN_ORDER_NOT_MET",
        `Minimum order value of ₹${fromMinorUnits(minOrderMinor)} is required for this coupon.`,
      );
    }

    const discountAmountMinor = validateCouponDiscountMinor(coupon, subtotalMinor, now);
    sendSuccess(res, {
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountAmountMinor,
      discountAmount: fromMinorUnits(discountAmountMinor),
      subtotalMinor,
      currency: "INR",
      stackable: coupon.stackable ?? false,
    });
  } catch (err) {
    next(err);
  }
});
