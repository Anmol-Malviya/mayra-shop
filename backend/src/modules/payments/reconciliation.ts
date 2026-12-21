import type { PaymentStatus } from "../../utils/stateMachines.js";

export interface ProviderPaymentSnapshot {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface ReconciliationResult {
  ok: boolean;
  reason?: string;
}

export function toPaise(amountInRupees: number): number {
  if (!Number.isFinite(amountInRupees) || amountInRupees < 0) {
    throw new Error("Invalid monetary amount");
  }
  return Math.round(amountInRupees * 100);
}

export function reconcileProviderPayment(params: {
  internalTotalRupees: number;
  internalCurrency: string;
  expectedRazorpayOrderId: string;
  providerPayment: ProviderPaymentSnapshot;
}): ReconciliationResult {
  const { internalTotalRupees, internalCurrency, expectedRazorpayOrderId, providerPayment } = params;

  if (providerPayment.order_id !== expectedRazorpayOrderId) {
    return { ok: false, reason: "PROVIDER_ORDER_ID_MISMATCH" };
  }

  const expectedPaise = toPaise(internalTotalRupees);
  if (!Number.isInteger(providerPayment.amount) || providerPayment.amount !== expectedPaise) {
    return { ok: false, reason: "PAYMENT_AMOUNT_MISMATCH" };
  }

  if (providerPayment.currency.toUpperCase() !== internalCurrency.toUpperCase()) {
    return { ok: false, reason: "PAYMENT_CURRENCY_MISMATCH" };
  }

  if (providerPayment.status !== "captured" && providerPayment.status !== "authorized") {
    return { ok: false, reason: "INVALID_PROVIDER_PAYMENT_STATUS" };
  }

  return { ok: true };
}

const PROTECTED_TERMINAL_STATES: Set<PaymentStatus> = new Set([
  "captured",
  "partially_refunded",
  "refunded",
  "disputed",
]);

export function canApplyPaymentEvent(
  currentStatus: PaymentStatus,
  incomingEvent: "payment.captured" | "payment.failed" | "refund.processed" | "refund.failed",
): boolean {
  if (incomingEvent === "payment.failed") {
    return !PROTECTED_TERMINAL_STATES.has(currentStatus);
  }
  if (incomingEvent === "payment.captured") {
    return !PROTECTED_TERMINAL_STATES.has(currentStatus);
  }
  if (incomingEvent === "refund.processed" || incomingEvent === "refund.failed") {
    return currentStatus === "captured" || currentStatus === "partially_refunded" || currentStatus === "disputed";
  }
  return false;
}
