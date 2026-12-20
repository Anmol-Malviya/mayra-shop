export interface PricingLineItem {
  unitPrice: number;
  quantity: number;
  taxRate: number;
}

export interface CouponInput {
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  isActive: boolean;
  validFrom?: Date;
  validUntil?: Date;
  usageLimit?: number;
  usedCount: number;
}

export interface OrderPricingSummary {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxAmount: number;
  shippingCost: number;
  total: number;
}

export function validateCouponDiscount(
  coupon: CouponInput | null | undefined,
  subtotal: number,
  now = new Date(),
): number {
  if (!coupon || !coupon.isActive) return 0;
  if (coupon.validFrom && now < coupon.validFrom) return 0;
  if (coupon.validUntil && now > coupon.validUntil) return 0;
  if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) return 0;
  if (subtotal < coupon.minOrderValue) return 0;

  let discount =
    coupon.discountType === "percentage"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscount !== undefined) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  return Math.max(0, Math.min(Math.round(discount * 100) / 100, subtotal));
}

export function calculateOrderTotals(
  items: PricingLineItem[],
  discount = 0,
  shippingCost = 0,
): OrderPricingSummary {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const clampedDiscount = Math.max(0, Math.min(discount, subtotal));
  const taxableAmount = Math.max(0, subtotal - clampedDiscount);

  const taxAmount =
    subtotal > 0
      ? items.reduce((sum, item) => {
          const lineTotal = item.unitPrice * item.quantity;
          const share = lineTotal / subtotal;
          const lineTaxable = Math.max(0, lineTotal - clampedDiscount * share);
          return sum + (lineTaxable * item.taxRate) / 100;
        }, 0)
      : 0;

  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  const roundedDiscount = Math.round(clampedDiscount * 100) / 100;
  const roundedTaxable = Math.round(taxableAmount * 100) / 100;
  const roundedTax = Math.round(taxAmount * 100) / 100;
  const roundedShipping = Math.round(Math.max(0, shippingCost) * 100) / 100;
  const total = Math.round((roundedTaxable + roundedTax + roundedShipping) * 100) / 100;

  return {
    subtotal: roundedSubtotal,
    discount: roundedDiscount,
    taxableAmount: roundedTaxable,
    taxAmount: roundedTax,
    shippingCost: roundedShipping,
    total,
  };
}

export const indianPincodeRegex = /^[1-9][0-9]{5}$/;
export const indianPhoneRegex = /^[6-9][0-9]{9}$/;
