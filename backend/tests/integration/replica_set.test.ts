import "dotenv/config";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ProductModel } from "../../src/modules/products/product.model.js";
import { InventoryReservationModel } from "../../src/modules/inventory/reservation.model.js";
import {
  releaseReservationOnce,
  reserveStockAtomically,
} from "../../src/modules/inventory/reservation.service.js";

const runIntegration = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.MONGODB_URI);

describe.skipIf(!runIntegration)("MongoDB Replica-Set Integration Tests", () => {
  const testSlug = `it-test-${crypto.randomBytes(4).toString("hex")}`;
  let productId = "";

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 8000 });
    const p = await ProductModel.create({
      name: "Integration Test Kurta",
      slug: testSlug,
      description: "Temporary integration test document",
      sku: `IT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      categorySlug: "kurtas",
      basePrice: 1999,
      stock: 1,
      reservedQuantity: 0,
      status: "published",
    });
    productId = String(p._id);
  });

  afterAll(async () => {
    if (productId) {
      await InventoryReservationModel.deleteMany({ productId });
      await ProductModel.deleteOne({ _id: productId });
    }
    await mongoose.disconnect();
  });

  it("prevents overselling under concurrent reservation for the last available unit", async () => {
    const key1 = `it-res-1-${Date.now()}`;
    const key2 = `it-res-2-${Date.now()}`;
    const results = await Promise.allSettled([
      reserveStockAtomically({ productId, variantSku: "BASE", quantity: 1, idempotencyKey: key1 }),
      reserveStockAtomically({ productId, variantSku: "BASE", quantity: 1, idempotencyKey: key2 }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const reservation = (fulfilled[0] as PromiseFulfilledResult<{ _id: mongoose.Types.ObjectId }>).value;
    const firstRelease = await releaseReservationOnce(String(reservation._id), "RELEASED");
    const secondRelease = await releaseReservationOnce(String(reservation._id), "RELEASED");
    expect(firstRelease).toBe(true);
    expect(secondRelease).toBe(false);

    const after = await ProductModel.findById(productId).lean<{ stock: number; reservedQuantity: number }>();
    expect(after?.stock).toBe(1);
    expect(after?.reservedQuantity).toBe(0);
  });
});
