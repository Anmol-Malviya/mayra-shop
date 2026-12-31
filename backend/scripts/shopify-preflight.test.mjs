import test from "node:test";
import assert from "node:assert/strict";
import { validateShopifyEnv } from "./shopify-preflight.mjs";

const validEnv = {
  SHOPIFY_STORE_DOMAIN: "mayra-ethnic.myshopify.com",
  SHOPIFY_API_VERSION: "2026-10",
  SHOPIFY_ADMIN_ACCESS_TOKEN: "shpat-example",
  SHOPIFY_STOREFRONT_PRIVATE_TOKEN: "private-example",
  SHOPIFY_WEBHOOK_SECRET: "webhook-example",
  NEXT_PUBLIC_SHOPIFY_STOREFRONT_PUBLIC_TOKEN: "public-example",
};

test("accepts a complete Shopify environment", () => {
  assert.equal(validateShopifyEnv(validEnv).ok, true);
});

test("rejects a domain containing a protocol or path", () => {
  const result = validateShopifyEnv({ ...validEnv, SHOPIFY_STORE_DOMAIN: "https://mayra-ethnic.myshopify.com/admin" });
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /canonical/);
});

test("rejects unsupported API version formats", () => {
  const result = validateShopifyEnv({ ...validEnv, SHOPIFY_API_VERSION: "latest" });
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /SHOPIFY_API_VERSION/);
});

test("rejects reuse of private token as public token", () => {
  const result = validateShopifyEnv({
    ...validEnv,
    NEXT_PUBLIC_SHOPIFY_STOREFRONT_PUBLIC_TOKEN: validEnv.SHOPIFY_STOREFRONT_PRIVATE_TOKEN,
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /must be different/);
});

test("reports missing required credentials without revealing values", () => {
  const result = validateShopifyEnv({});
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 5);
  assert.equal(JSON.stringify(result).includes("shpat"), false);
});
