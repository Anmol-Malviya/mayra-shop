import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { assertInventoryInvariant } from "../src/modules/inventory/reservation.service.js";
import { verifyRazorpayWebhookSignature } from "../src/modules/payments/razorpay.verify.js";

describe("Phase 3.1 Remediation invariants", () => {
  it("enforces 0 <= reservedQuantity <= stock invariant", () => {
    expect(assertInventoryInvariant(10, 0)).toBe(true);
    expect(assertInventoryInvariant(10, 10)).toBe(true);
    expect(assertInventoryInvariant(10, 11)).toBe(false);
    expect(assertInventoryInvariant(-1, 0)).toBe(false);
    expect(assertInventoryInvariant(5, -1)).toBe(false);
  });

  it("verifies exact raw Buffer bytes for Razorpay webhooks", () => {
    const secret = "whsec_test_123";
    const exactBytes = Buffer.from('{"event":"payment.captured","id":1}');
    const reserializedBytes = Buffer.from(JSON.stringify(JSON.parse(exactBytes.toString("utf8"))));
    const validSig = crypto.createHmac("sha256", secret).update(exactBytes).digest("hex");

    expect(verifyRazorpayWebhookSignature(exactBytes, validSig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(Buffer.from('{"event": "payment.captured", "id": 1}'), validSig, secret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(reserializedBytes, validSig, secret)).toBe(true);
  });
});
