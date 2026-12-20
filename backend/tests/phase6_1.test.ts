import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../src/modules/payments/razorpay.verify.js";
import {
  canApplyPaymentEvent,
  reconcileProviderPayment,
} from "../src/modules/payments/reconciliation.js";

describe("Phase 6.1: Razorpay reliability & checkout hardening", () => {
  const secret = "test_secret_key_for_unit_tests";

  it("rejects tampered or missing payment signatures", () => {
    const orderId = "order_P61TEST001";
    const paymentId = "pay_P61TEST001";
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyRazorpayPaymentSignature(orderId, paymentId, validSig, secret)).toBe(true);
    expect(verifyRazorpayPaymentSignature(orderId, paymentId, "bad_sig", secret)).toBe(false);
    expect(verifyRazorpayPaymentSignature(orderId, paymentId, "", secret)).toBe(false);
    expect(verifyRazorpayPaymentSignature("", paymentId, validSig, secret)).toBe(false);
  });

  it("verifies webhook signature strictly against raw request bytes", () => {
    const rawBody = Buffer.from(JSON.stringify({ event: "payment.captured", payload: {} }), "utf8");
    const validSig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const modifiedBody = Buffer.from(JSON.stringify({ event: "payment.captured", payload: { x: 1 } }), "utf8");

    expect(verifyRazorpayWebhookSignature(rawBody, validSig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(modifiedBody, validSig, secret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, "", secret)).toBe(false);
  });

  it("rejects provider reconciliation on order, amount, currency, or status mismatch", () => {
    const base = {
      internalTotalRupees: 2499,
      internalCurrency: "INR",
      expectedRazorpayOrderId: "order_123",
      providerPayment: {
        id: "pay_123",
        order_id: "order_123",
        amount: 249900,
        currency: "INR",
        status: "captured",
      },
    };

    expect(reconcileProviderPayment(base)).toEqual({ ok: true });
    expect(
      reconcileProviderPayment({
        ...base,
        providerPayment: { ...base.providerPayment, order_id: "order_999" },
      }),
    ).toEqual({ ok: false, reason: "PROVIDER_ORDER_ID_MISMATCH" });
    expect(
      reconcileProviderPayment({
        ...base,
        providerPayment: { ...base.providerPayment, amount: 249800 },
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

  it("never downgrades a captured, refunded, or disputed payment on payment.failed", () => {
    expect(canApplyPaymentEvent("captured", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("partially_refunded", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("refunded", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("disputed", "payment.failed")).toBe(false);
    expect(canApplyPaymentEvent("pending", "payment.failed")).toBe(true);
    expect(canApplyPaymentEvent("failed", "payment.captured")).toBe(true);
    expect(canApplyPaymentEvent("captured", "payment.captured")).toBe(false);
  });
});
