/**
 * Read-only audit of the existing MongoDB product catalogue before Shopify migration.
 * Does not create/update/delete MongoDB or Shopify records.
 * Run: npm run shopify:audit
 */
import mongoose from "mongoose";
import { env } from "../src/config/env.js";
import { ProductModel } from "../src/modules/products/product.model.js";

type Issue = { productId: string; slug: string; sku?: string; issue: string };

async function main() {
  await mongoose.connect(env.MONGODB_URI);
  try {
    const products = await ProductModel.find({}).lean();
    const issues: Issue[] = [];
    const skuOwners = new Map<string, string>();

    for (const product of products) {
      const productId = String(product._id);
      const registerSku = (sku: string | undefined, kind: string) => {
        const normalized = (sku ?? "").trim().toUpperCase();
        if (!normalized) {
          issues.push({ productId, slug: product.slug, issue: "Missing " + kind + " SKU" });
          return;
        }
        const previous = skuOwners.get(normalized);
        if (previous) {
          issues.push({ productId, slug: product.slug, sku: normalized, issue: "Duplicate SKU; first seen on " + previous });
        } else {
          skuOwners.set(normalized, productId);
        }
      };

      registerSku(product.sku, "product");
      if (!product.name?.trim()) issues.push({ productId, slug: product.slug, issue: "Missing product name" });
      if (!product.slug?.trim()) issues.push({ productId, slug: "", issue: "Missing product handle/slug" });
      if (!product.currency?.trim()) issues.push({ productId, slug: product.slug, issue: "Missing currency" });
      if (!Number.isFinite(product.basePrice) || product.basePrice < 0) {
        issues.push({ productId, slug: product.slug, issue: "Invalid base price" });
      }
      if (!Array.isArray(product.images) || product.images.length === 0) {
        issues.push({ productId, slug: product.slug, issue: "No product images" });
      }

      const variants = Array.isArray(product.variants) ? product.variants : [];
      for (const variant of variants) {
        registerSku(variant.sku, "variant");
        if (!Number.isInteger(variant.stock) || variant.stock < 0) {
          issues.push({ productId, slug: product.slug, sku: variant.sku, issue: "Invalid variant stock" });
        }
        if (!Number.isInteger(variant.reservedQuantity) || variant.reservedQuantity < 0) {
          issues.push({ productId, slug: product.slug, sku: variant.sku, issue: "Invalid variant reserved quantity" });
        }
        if ((variant.reservedQuantity ?? 0) > (variant.stock ?? 0)) {
          issues.push({ productId, slug: product.slug, sku: variant.sku, issue: "Reserved quantity exceeds stock" });
        }
      }
      if ((product.reservedQuantity ?? 0) > (product.stock ?? 0)) {
        issues.push({ productId, slug: product.slug, issue: "Product reserved quantity exceeds stock" });
      }
    }

    const summary = {
      mode: "READ_ONLY",
      totalProducts: products.length,
      publishedProducts: products.filter((p) => p.status === "published").length,
      draftProducts: products.filter((p) => p.status === "draft").length,
      archivedProducts: products.filter((p) => p.status === "archived").length,
      totalVariants: products.reduce((sum, p) => sum + (p.variants?.length ?? 0), 0),
      uniqueSkuCount: skuOwners.size,
      issueCount: issues.length,
      readyForMigration: issues.length === 0,
    };

    console.log(JSON.stringify({ summary, issues }, null, 2));
    if (issues.length > 0) process.exitCode = 2;
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Shopify catalogue audit failed:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
