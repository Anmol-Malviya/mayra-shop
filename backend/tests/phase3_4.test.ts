import { describe, expect, it } from "vitest";
import { hashOrderPayload, resolveOrderVariant } from "../src/modules/orders/idempotency.model.js";

describe("Order idempotency payload hashing", () => {
  it("produces identical hashes for identical payloads and differs on changes", () => {
    const a = { items: [{ sku: "K-1", qty: 1 }], coupon: null };
    const b = { items: [{ sku: "K-1", qty: 1 }], coupon: null };
    const c = { items: [{ sku: "K-1", qty: 2 }], coupon: null };

    expect(hashOrderPayload(a)).toBe(hashOrderPayload(b));
    expect(hashOrderPayload(a)).not.toBe(hashOrderPayload(c));
  });
});

describe("Strict variant resolution", () => {
  const variants = [
    { sku: "ME-K-M-IV", isActive: true },
    { sku: "ME-K-L-IV", isActive: false },
  ];

  it("allows product-level fallback only when product has no variants", () => {
    expect(resolveOrderVariant([], "ME-BASE")).toEqual({ ok: true, variant: null });
    expect(resolveOrderVariant(undefined, "ME-BASE")).toEqual({ ok: true, variant: null });
  });

  it("requires exact active SKU when variants exist", () => {
    expect(resolveOrderVariant(variants, "ME-K-M-IV")).toEqual({
      ok: true,
      variant: variants[0],
    });
    expect(resolveOrderVariant(variants, "UNKNOWN-SKU")).toMatchObject({
      ok: false,
      code: "VARIANT_NOT_FOUND",
    });
    expect(resolveOrderVariant(variants, "ME-K-L-IV")).toMatchObject({
      ok: false,
      code: "VARIANT_INACTIVE",
    });
  });
});
