#!/usr/bin/env node
/**
 * Read-only Shopify configuration preflight.
 * Default mode validates environment variables only.
 * Pass --probe-shopify to perform a read-only Admin GraphQL shop query.
 */
import process from "node:process";

export function validateShopifyEnv(env = process.env) {
  const errors = [];
  const domain = (env.SHOPIFY_STORE_DOMAIN ?? "").trim().toLowerCase();
  const apiVersion = (env.SHOPIFY_API_VERSION ?? "").trim();
  const adminToken = (env.SHOPIFY_ADMIN_ACCESS_TOKEN ?? "").trim();
  const storefrontPrivateToken = (env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN ?? "").trim();
  const webhookSecret = (env.SHOPIFY_WEBHOOK_SECRET ?? "").trim();

  if (!domain) errors.push("SHOPIFY_STORE_DOMAIN is required.");
  else if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)) {
    errors.push("SHOPIFY_STORE_DOMAIN must be the canonical *.myshopify.com hostname (no protocol or path).");
  }
  if (!/^\d{4}-(01|04|07|10)$/.test(apiVersion)) {
    errors.push("SHOPIFY_API_VERSION must be a supported quarterly version such as 2026-10.");
  }
  if (!adminToken) errors.push("SHOPIFY_ADMIN_ACCESS_TOKEN is required for Admin API preflight.");
  if (!storefrontPrivateToken) errors.push("SHOPIFY_STOREFRONT_PRIVATE_TOKEN is required for server-side Storefront API requests.");
  if (!webhookSecret) errors.push("SHOPIFY_WEBHOOK_SECRET is required before webhook endpoints are enabled.");

  const publicToken = (env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_PUBLIC_TOKEN ?? "").trim();
  if (publicToken && publicToken === storefrontPrivateToken) {
    errors.push("Public and private Storefront API tokens must be different.");
  }

  return {
    ok: errors.length === 0,
    errors,
    config: {
      domain: domain || null,
      apiVersion: apiVersion || null,
      hasAdminToken: Boolean(adminToken),
      hasStorefrontPrivateToken: Boolean(storefrontPrivateToken),
      hasWebhookSecret: Boolean(webhookSecret),
      hasStorefrontPublicToken: Boolean(publicToken),
    },
  };
}

async function probeAdminApi(config, env = process.env) {
  const endpoint = "https://" + config.domain + "/admin/api/" + config.apiVersion + "/graphql.json";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": env.SHOPIFY_ADMIN_ACCESS_TOKEN.trim(),
    },
    body: JSON.stringify({
      query: "query ShopifyConnectionPreflight { shop { name currencyCode primaryDomain { url } } }",
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error("Shopify Admin API returned HTTP " + response.status + ". Check the store domain, token and read permission.");
  }

  const payload = await response.json();
  if (payload.errors?.length || !payload.data?.shop) {
    throw new Error("Shopify Admin API query failed: " + JSON.stringify(payload.errors ?? "Missing shop data"));
  }

  return {
    name: payload.data.shop.name,
    currencyCode: payload.data.shop.currencyCode,
    primaryDomain: payload.data.shop.primaryDomain?.url ?? null,
  };
}

async function main() {
  const result = validateShopifyEnv();
  console.log("MAYRA Shopify preflight (read-only)");
  console.log(JSON.stringify(result.config, null, 2));

  if (!result.ok) {
    console.error("\nConfiguration errors:");
    for (const error of result.errors) console.error("- " + error);
    process.exitCode = 1;
    return;
  }

  console.log("\nEnvironment validation passed.");
  if (!process.argv.includes("--probe-shopify")) {
    console.log("No network request made. Add --probe-shopify for a read-only Admin API connection test.");
    return;
  }

  try {
    const shop = await probeAdminApi(result.config);
    console.log("\nShopify Admin API connection passed:");
    console.log(JSON.stringify(shop, null, 2));
  } catch (error) {
    console.error("\nShopify connection failed: " + (error instanceof Error ? error.message : String(error)));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file:").href) {
  await main();
}
