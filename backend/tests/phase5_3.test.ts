import { describe, expect, it } from "vitest";
import { canApplyPaymentEvent, reconcileProviderPayment } from "../src/modules/payments/reconciliation.js";

describe("Phase 5.3 — Webhook Provider Reconciliation & Ordering", () => {
  it("accepts a matching captured payment snapshot", () => {
    const res = reconcileProviderPayment({
      internalTotalRupees: 2798.88,
      internalCurrency: "INR",
      expectedRazorpayOrderId: "order_test_123",
      providerPayment: {
        id: "pay_test_1",
        order_id: "order_test_123",
        amount: 279888,
        currency: "INR",
        status: "captured",
      },
    });
    expect(res).toEqual({ ok: true });
  });

  it("rejects wrong amount, wrong currency, mismatched order ID, and invalid status", () => {
    expect(
      reconcileProviderPayment({
        internalTotalRupees: 1000,
        internalCurrency: "INR",
        expectedRazorpayOrderId: "order_1",
        providerPayment: { id: "pay_1", order_id: "order_1", amount: 99900, currency: "INR", status: "captured" },
      }),
    ).toEqual({ ok: false, reason: "PAYMENT_AMOUNT_MISMATCH" });

    expect(
      reconcileProviderPayment({
        internalTotalRupees: 1000,
        internalCurrency: "INR",
        expectedRazorpayOrderId: "order_1",
        providerPayment: { id: "pay_1", order_id: "order_1", amount: 100000, currency: "USD", status: "captured" },
      }),
    ).toEqual({ ok: false, reason: "PAYMENT_CURRENCY_MISMATCH" });

    expect(
      reconcileProviderPayment({
        internalTotalRupees: 1000,
        internalCurrency: "INR",
        expectedRazorpayOrderId: "order_1",
        providerPayment: { id: "pay_1", order_id: "order_other", amount: 100000, currency: "INR", status: "captured" },
      }),
    ).toEqual({ ok: false, reason: "PROVIDER_ORDER_ID_MISMATCH" });

    expect(
      reconcileProviderPayment({
        internalTotalRupees: 1000,
        internalCurrency: "INR",
        expectedRazorpayOrderId: "order_1",
        providerPayment: { id: "pay_1", order_id: "order_1", amount: 100000, currency: "INR", status: "failed" },
      }),
    ).toEqual({ ok: false, reason: "INVALID_PROVIDER_PAYMENT_STATUS" });
  });

  it("prevents downgrading captured/refunded payments and allows failed -> captured", () => {
    expect(canApplyPaymentEvent("failed", "payment.captured")).toBe(true);
    expect(canApplyPaymentEvent("captured", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("captured", "payment.captured")).toBe(false);
    expect(canApplyPaymentEvent("refunded", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("partially_refunded", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("pending", "payment.failed")).toBe(true);
  });
});
