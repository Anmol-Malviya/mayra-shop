# MAYRA ETHNIC — Shopify Phase 0 and Phase 1

Status: preparation only. No Shopify products, inventory, orders, checkout settings, domains, themes, or live storefront have been changed.

## Confirmed target architecture

- Next.js remains the customer-facing storefront.
- Shopify is the intended commerce system of record for products, variants, inventory, carts, checkout, payments, discounts, and orders.
- MongoDB remains for custom CMS/showroom content, analytics, audit records, and integration metadata.
- Existing MongoDB commerce routes remain untouched until a separately reviewed cutover.
- All migration commands in this phase are read-only.

## Phase 0 — readiness and source audit

1. Take and verify a MongoDB backup before any future migration.
2. Run npm run shopify:audit from backend/.
3. Resolve duplicate product/variant SKUs, missing handles, missing images, invalid prices, and impossible stock/reservation values.
4. Export a source catalogue snapshot and retain it with a migration timestamp.
5. Map each source product and variant to Shopify GIDs using SKU as the stable matching key. Do not match on title alone.
6. Decide how product-level stock (products without variants) maps to Shopify's inventory item model.
7. Record the exact existing Shopify store domain and verify it is the intended MAYRA store before using credentials.

### Source-to-Shopify mapping

| MongoDB source | Shopify destination |
|---|---|
| name | Product title |
| slug | Product handle |
| description | Product description HTML (sanitized) |
| sku | Product/variant SKU; variant SKU is the inventory identity |
| basePrice / salePrice | Variant price / compare-at price after business-rule review |
| images[].url | Product media |
| variants[].size | Size option |
| variants[].color | Color option |
| variants[].sku | Variant SKU |
| variants[].stock | Shopify inventory quantity after reservation reconciliation |
| categorySlug / collectionSlugs | Product taxonomy / Shopify collections |
| tags | Shopify tags |
| seo.title / seo.description | Shopify SEO fields |
| featured, isNewArrival, isBestseller, showroomOrder | Shopify metafields/tags for custom merchandising |

### Inventory migration rule

Do not copy stock blindly. First reconcile active MongoDB reservations and pending orders. Shopify inventory should receive the verified sellable quantity according to a documented policy; never import both on-hand and reserved values as available stock.

## Phase 1 — connection and credential validation

1. Install the Shopify Headless sales channel in the intended Shopify store.
2. Create a named storefront for MAYRA ETHNIC.
3. Grant only required Storefront API permissions.
4. Create a custom app/Admin API credential with least-privilege product, inventory, order, and webhook scopes needed for the planned integration.
5. Configure webhook secret and HTTPS callback URL when webhook routes are implemented.
6. Store all private credentials in backend/Vercel/Render secret stores.
7. Run environment preflight.
8. Run read-only Admin API probe and verify store name, currency, and domain manually.

## Commands

From backend/:

~~~bash
cp .env.shopify.example .env
# Fill credentials in your local ignored .env file.
npm run shopify:preflight
npm run shopify:preflight -- --probe-shopify
npm run shopify:audit
npm run shopify:test
~~~

The preflight does not print tokens. The API probe performs only a read-only shop GraphQL query. The catalogue audit only reads MongoDB and emits a report; it never writes to either system.

## Phase 1 acceptance criteria

- Store domain is the confirmed MAYRA ETHNIC store, not an unrelated or development store.
- Admin GraphQL shop query succeeds with expected store identity and INR currency.
- Storefront credentials are present and private token remains server-only.
- Webhook secret is present before webhook endpoints are enabled.
- Environment test suite passes.
- MongoDB catalogue audit report is reviewed and all blocking data-quality issues have owners.
- No product migration, inventory adjustment, checkout change, theme publication, domain change, or production deployment has occurred.

## Known blockers / manual inputs

- Confirm exact Shopify store domain and whether the connected Shopify account's trial store is the intended MAYRA ETHNIC store.
- Trial stores cannot start selling until the merchant upgrades to an eligible paid plan.
- Obtain private credentials through Shopify Admin; do not paste them into GitHub or public chat.
- Confirm product pricing/compare-at semantics, tax treatment, shipping rules, and reservation reconciliation before bulk import.
- Confirm Shopify's supported payment provider configuration for the Indian merchant before launch.

## Rollback

This phase has no runtime or data mutation, so rollback is simply reverting the preparation branch. Future product migration must be idempotent, use a durable SKU-to-GID mapping, produce a before/after report, and support a controlled pause before storefront cutover.
