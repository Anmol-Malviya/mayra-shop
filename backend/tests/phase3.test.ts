import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  calculateOrderTotalsMinor,
  indianPhoneRegex,
  indianPincodeRegex,
  validateCouponDiscount,
  validateCouponDiscountMinor,
} from "../src/modules/orders/pricing.js";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../src/modules/payments/razorpay.verify.js";

describe("Checkout pricing & GST calculation", () => {
  it("computes subtotal, clamped discount, proportional GST, and total", () => {
    const summary = calculateOrderTotals(
      [{ unitPrice: 2000, quantity: 2, taxRate: 12 }],
      500,
      100,
    );
    expect(summary.subtotal).toBe(4000);
    expect(summary.discount).toBe(500);
    expect(summary.taxableAmount).toBe(3500);
    expect(summary.taxAmount).toBe(420);
    expect(summary.total).toBe(4020);
    expect(summary.totalMinor).toBe(402000);
    expect(summary.currency).toBe("INR");
  });

  it("computes integer-paise totals without floating-point drift", () => {
    const minor = calculateOrderTotalsMinor(
      [
        { unitPriceMinor: 1999, quantity: 3, taxRate: 12 },
        { unitPriceMinor: 1005, quantity: 1, taxRate: 5 },
      ],
      500,
      9900,
    );
    expect(minor.currency).toBe("INR");
    expect(Number.isInteger(minor.subtotalMinor)).toBe(true);
    expect(Number.isInteger(minor.discountMinor)).toBe(true);
    expect(Number.isInteger(minor.taxAmountMinor)).toBe(true);
    expect(Number.isInteger(minor.totalMinor)).toBe(true);
    expect(minor.subtotalMinor).toBe(7002);
    expect(minor.taxableAmountMinor).toBe(6502);
    expect(minor.totalMinor).toBe(minor.taxableAmountMinor + minor.taxAmountMinor + minor.shippingCostMinor);

    const couponMinor = validateCouponDiscountMinor(
      {
        discountType: "percentage",
        discountValue: 10,
        minOrderValue: 50,
        isActive: true,
        usedCount: 0,
      },
      7002,
    );
    expect(Number.isInteger(couponMinor)).toBe(true);
    expect(couponMinor).toBe(700);
  });

  it("validates percentage and fixed coupons safely", () => {
    const pct = validateCouponDiscount(
      {
        discountType: "percentage",
        discountValue: 20,
        minOrderValue: 1000,
        maxDiscount: 500,
        isActive: true,
        usedCount: 0,
      },
      4000,
    );
    expect(pct).toBe(500);

    const expired = validateCouponDiscount(
      {
        discountType: "fixed",
        discountValue: 300,
        minOrderValue: 0,
        isActive: true,
        validUntil: new Date("2020-01-01"),
        usedCount: 0,
      },
      2000,
      new Date("2026-01-01"),
    );
    expect(expired).toBe(0);
  });

  it("validates Indian PIN code and phone formats", () => {
    expect(indianPincodeRegex.test("400001")).toBe(true);
    expect(indianPincodeRegex.test("001234")).toBe(false);
    expect(indianPhoneRegex.test("9876543210")).toBe(true);
    expect(indianPhoneRegex.test("1234567890")).toBe(false);
  });
});

describe("Razorpay HMAC signature verification", () => {
  it("verifies valid payment signatures and rejects tampered ones", () => {
    const secret = "test_secret_key";
    const orderId = "order_123";
    const paymentId = "pay_456";
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyRazorpayPaymentSignature(orderId, paymentId, validSig, secret)).toBe(true);
    expect(verifyRazorpayPaymentSignature(orderId, paymentId, "tampered", secret)).toBe(false);
  });

  it("verifies webhook signatures using raw body", () => {
    const secret = "webhook_secret";
    const rawBody = JSON.stringify({ event: "payment.captured" });
    const sig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody + " ", sig, secret)).toBe(false);
  });
});
