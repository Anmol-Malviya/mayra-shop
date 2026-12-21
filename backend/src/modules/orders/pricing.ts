export interface PricingLineItemMinor {
  unitPriceMinor: number;
  quantity: number;
  taxRate: number;
}

export interface PricingLineItem {
  unitPrice: number;
  quantity: number;
  taxRate: number;
}

export interface CouponInput {
  discountType: "percentage" | "fixed";
  discountValue: number;
  discountValueMinor?: number;
  minOrderValue: number;
  minOrderValueMinor?: number;
  maxDiscount?: number;
  maxDiscountMinor?: number;
  isActive: boolean;
  validFrom?: Date;
  validUntil?: Date;
  usageLimit?: number;
  usedCount: number;
}

export interface OrderPricingSummaryMinor {
  currency: "INR";
  subtotalMinor: number;
  discountMinor: number;
  taxableAmountMinor: number;
  taxAmountMinor: number;
  shippingCostMinor: number;
  totalMinor: number;
}

export interface OrderPricingSummary {
  currency: "INR";
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxAmount: number;
  shippingCost: number;
  total: number;
  subtotalMinor: number;
  discountMinor: number;
  taxableAmountMinor: number;
  taxAmountMinor: number;
  shippingCostMinor: number;
  totalMinor: number;
}

export function toMinorUnits(amountInMajor: number): number {
  if (!Number.isFinite(amountInMajor) || amountInMajor < 0) {
    throw new Error("Invalid monetary amount");
  }
  return Math.round(amountInMajor * 100);
}

export function fromMinorUnits(amountMinor: number): number {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) {
    throw new Error("Invalid minor monetary amount");
  }
  return amountMinor / 100;
}

/**
 * Authoritative coupon discount calculation in integer minor units (paise for INR).
 */
export function validateCouponDiscountMinor(
  coupon: CouponInput | null | undefined,
  subtotalMinor: number,
  now = new Date(),
): number {
  if (!coupon || !coupon.isActive) return 0;
  if (coupon.validFrom && now < coupon.validFrom) return 0;
  if (coupon.validUntil && now > coupon.validUntil) return 0;
  if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) return 0;

  const minOrderMinor = coupon.minOrderValueMinor ?? toMinorUnits(coupon.minOrderValue);
  if (subtotalMinor < minOrderMinor) return 0;

  let discountMinor =
    coupon.discountType === "percentage"
      ? Math.round((subtotalMinor * coupon.discountValue) / 100)
      : (coupon.discountValueMinor ?? toMinorUnits(coupon.discountValue));

  if (coupon.maxDiscountMinor !== undefined || coupon.maxDiscount !== undefined) {
    const capMinor = coupon.maxDiscountMinor ?? toMinorUnits(coupon.maxDiscount!);
    discountMinor = Math.min(discountMinor, capMinor);
  }
  return Math.max(0, Math.min(discountMinor, subtotalMinor));
}

/**
 * Authoritative order totals calculation in integer minor units (paise for INR).
 */
export function calculateOrderTotalsMinor(
  items: PricingLineItemMinor[],
  discountMinor = 0,
  shippingCostMinor = 0,
): OrderPricingSummaryMinor {
  const subtotalMinor = items.reduce(
    (sum, item) => sum + Math.round(item.unitPriceMinor) * item.quantity,
    0,
  );
  const clampedDiscountMinor = Math.max(0, Math.min(Math.round(discountMinor), subtotalMinor));
  const taxableAmountMinor = Math.max(0, subtotalMinor - clampedDiscountMinor);

  const taxAmountMinor =
    subtotalMinor > 0
      ? items.reduce((sum, item) => {
          const lineTotalMinor = Math.round(item.unitPriceMinor) * item.quantity;
          const lineDiscountMinor = Math.round((clampedDiscountMinor * lineTotalMinor) / subtotalMinor);
          const lineTaxableMinor = Math.max(0, lineTotalMinor - lineDiscountMinor);
          return sum + Math.round((lineTaxableMinor * item.taxRate) / 100);
        }, 0)
      : 0;

  const clampedShippingMinor = Math.max(0, Math.round(shippingCostMinor));
  const totalMinor = taxableAmountMinor + taxAmountMinor + clampedShippingMinor;

  return {
    currency: "INR",
    subtotalMinor,
    discountMinor: clampedDiscountMinor,
    taxableAmountMinor,
    taxAmountMinor,
    shippingCostMinor: clampedShippingMinor,
    totalMinor,
  };
}

/**
 * Backward-compatible wrapper delegating to integer-paise calculation.
 */
export function validateCouponDiscount(
  coupon: CouponInput | null | undefined,
  subtotal: number,
  now = new Date(),
): number {
  return fromMinorUnits(validateCouponDiscountMinor(coupon, toMinorUnits(subtotal), now));
}

/**
 * Backward-compatible wrapper delegating to integer-paise calculation.
 */
export function calculateOrderTotals(
  items: PricingLineItem[],
  discount = 0,
  shippingCost = 0,
): OrderPricingSummary {
  const minor = calculateOrderTotalsMinor(
    items.map((item) => ({
      unitPriceMinor: toMinorUnits(item.unitPrice),
      quantity: item.quantity,
      taxRate: item.taxRate,
    })),
    toMinorUnits(discount),
    toMinorUnits(shippingCost),
  );

  return {
    ...minor,
    subtotal: fromMinorUnits(minor.subtotalMinor),
    discount: fromMinorUnits(minor.discountMinor),
    taxableAmount: fromMinorUnits(minor.taxableAmountMinor),
    taxAmount: fromMinorUnits(minor.taxAmountMinor),
    shippingCost: fromMinorUnits(minor.shippingCostMinor),
    total: fromMinorUnits(minor.totalMinor),
  };
}

export const indianPincodeRegex = /^[1-9][0-9]{5}$/;
export const indianPhoneRegex = /^[6-9][0-9]{9}$/;
