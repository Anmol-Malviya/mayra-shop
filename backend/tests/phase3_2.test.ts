import { describe, expect, it } from "vitest";
import {
  canApplyPaymentEvent,
  reconcileProviderPayment,
  toPaise,
} from "../src/modules/payments/reconciliation.js";

describe("Integer paise conversion", () => {
  it("converts rupee amounts to exact integer paise without float drift", () => {
    expect(toPaise(1999.99)).toBe(199999);
    expect(toPaise(0)).toBe(0);
    expect(toPaise(100)).toBe(10000);
    expect(() => toPaise(-5)).toThrow();
  });
});

describe("Provider payment reconciliation", () => {
  const base = {
    internalTotalRupees: 2499.5,
    internalCurrency: "INR",
    expectedRazorpayOrderId: "order_abc",
    providerPayment: {
      id: "pay_xyz",
      order_id: "order_abc",
      amount: 249950,
      currency: "INR",
      status: "captured",
    },
  };

  it("accepts matching captured payment", () => {
    expect(reconcileProviderPayment(base)).toEqual({ ok: true });
  });

  it("rejects mismatched order ID, amount, currency, or invalid status", () => {
    expect(
      reconcileProviderPayment({
        ...base,
        providerPayment: { ...base.providerPayment, order_id: "order_other" },
      }),
    ).toEqual({ ok: false, reason: "PROVIDER_ORDER_ID_MISMATCH" });

    expect(
      reconcileProviderPayment({
        ...base,
        providerPayment: { ...base.providerPayment, amount: 249949 },
      }),
    ).toEqual({ ok: false, reason: "PAYMENT_AMOUNT_MISMATCH" });

    expect(
      reconcileProviderPayment({
        ...base,
        providerPayment: { ...base.providerPayment, currency: "USD" },
      }),
    ).toEqual({ ok: false, reason: "PAYMENT_CURRENCY_MISMATCH" });

    expect(
      reconcileProviderPayment({
        ...base,
        providerPayment: { ...base.providerPayment, status: "failed" },
      }),
    ).toEqual({ ok: false, reason: "INVALID_PROVIDER_PAYMENT_STATUS" });
  });
});

describe("Out-of-order payment webhook event protection", () => {
  it("never allows payment.failed to downgrade captured/refunded/disputed states", () => {
    expect(canApplyPaymentEvent("pending", "payment.failed")).toBe(true);
    expect(canApplyPaymentEvent("captured", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("partially_refunded", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("refunded", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("disputed", "payment.failed")).toBe(false);
  });

  it("prevents duplicate payment.captured and allows refunds only from eligible states", () => {
    expect(canApplyPaymentEvent("pending", "payment.captured")).toBe(true);
    expect(canApplyPaymentEvent("captured", "payment.captured")).toBe(false);
    expect(canApplyPaymentEvent("captured", "refund.processed")).toBe(true);
    expect(canApplyPaymentEvent("pending", "refund.processed")).toBe(false);
  });
});
