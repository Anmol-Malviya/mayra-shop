import "dotenv/config";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ProductModel, type IProduct } from "../../src/modules/products/product.model.js";
import { InventoryReservationModel } from "../../src/modules/inventory/reservation.model.js";
import { InventoryLedgerModel } from "../../src/modules/inventory/inventoryLedger.model.js";
import { OrderModel } from "../../src/modules/orders/order.model.js";
import {
  confirmReservationOnce,
  expireReservationOnce,
  releaseReservationOnce,
  reserveStockAtomically,
} from "../../src/modules/inventory/reservation.service.js";

const runIntegration = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.MONGODB_URI);

describe.skipIf(!runIntegration)("MongoDB Replica-Set Integration Tests (Phase 5.2)", () => {
  const createdProductIds: string[] = [];
  const createdOrderIds: string[] = [];

  async function createVariantProduct(opts?: { stock?: number; isActive?: boolean }) {
    const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    const skuActive = `VAR-M-${suffix}`;
    const skuInactive = `VAR-XL-${suffix}`;
    const p = await ProductModel.create({
      name: `IT Variant Kurta ${suffix}`,
      slug: `it-var-${suffix.toLowerCase()}`,
      description: "Temporary variant integration test document",
      sku: `ITV-${suffix}`,
      categorySlug: "kurtas",
      basePrice: 2499,
      stock: 0,
      reservedQuantity: 0,
      status: "published",
      variants: [
        {
          sku: skuActive,
          size: "M",
          color: "Maroon",
          stock: opts?.stock ?? 1,
          reservedQuantity: 0,
          isActive: opts?.isActive ?? true,
        },
        {
          sku: skuInactive,
          size: "XL",
          color: "Navy",
          stock: 5,
          reservedQuantity: 0,
          isActive: false,
        },
      ],
    });
    createdProductIds.push(String(p._id));
    return { productId: String(p._id), skuActive, skuInactive };
  }

  async function createBaseProduct(stock = 1) {
    const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    const p = await ProductModel.create({
      name: `IT Base Kurta ${suffix}`,
      slug: `it-base-${suffix.toLowerCase()}`,
      description: "Temporary non-variant integration test document",
      sku: `ITB-${suffix}`,
      categorySlug: "kurtas",
      basePrice: 1999,
      stock,
      reservedQuantity: 0,
      status: "published",
      variants: [],
    });
    createdProductIds.push(String(p._id));
    return { productId: String(p._id), sku: `ITB-${suffix}` };
  }

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 15000 });
    await InventoryLedgerModel.syncIndexes();
    await InventoryReservationModel.syncIndexes();
  }, 30000);

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      if (createdOrderIds.length > 0) {
        await OrderModel.deleteMany({ _id: { $in: createdOrderIds } });
      }
      if (createdProductIds.length > 0) {
        await InventoryLedgerModel.deleteMany({ productId: { $in: createdProductIds } });
        await InventoryReservationModel.deleteMany({ productId: { $in: createdProductIds } });
        await ProductModel.deleteMany({ _id: { $in: createdProductIds } });
      }
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }, 30000);

  it("prevents overselling under concurrent reservation on a variant with 1 available unit", async () => {
    const { productId, skuActive } = await createVariantProduct({ stock: 1 });
    const key1 = `it-v1-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
    const key2 = `it-v2-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;

    const results = await Promise.allSettled([
      reserveStockAtomically({ productId, variantSku: skuActive, quantity: 1, idempotencyKey: key1, actorId: "it-test" }),
      reserveStockAtomically({ productId, variantSku: skuActive, quantity: 1, idempotencyKey: key2, actorId: "it-test" }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const reservation = (fulfilled[0] as PromiseFulfilledResult<{ _id: mongoose.Types.ObjectId }>).value;

    const afterReserve = await ProductModel.findById(productId).lean<IProduct>();
    const vAfterReserve = afterReserve?.variants.find((v) => v.sku === skuActive);
    expect(vAfterReserve?.stock).toBe(1);
    expect(vAfterReserve?.reservedQuantity).toBe(1);

    const firstRelease = await releaseReservationOnce(String(reservation._id), "RELEASED", undefined, "it-test");
    const secondRelease = await releaseReservationOnce(String(reservation._id), "RELEASED", undefined, "it-test");
    expect(firstRelease).toBe(true);
    expect(secondRelease).toBe(false);

    const afterRelease = await ProductModel.findById(productId).lean<IProduct>();
    const vAfterRelease = afterRelease?.variants.find((v) => v.sku === skuActive);
    expect(vAfterRelease?.stock).toBe(1);
    expect(vAfterRelease?.reservedQuantity).toBe(0);

    const ledgerEntries = await InventoryLedgerModel.find({ reservationId: reservation._id }).lean();
    expect(ledgerEntries.map((e) => e.movementType).sort()).toEqual(["release", "reserve"]);
  });

  it("rejects wrong SKU and inactive variant without falling back to product-level stock", async () => {
    const { productId, skuInactive } = await createVariantProduct({ stock: 2 });

    await expect(
      reserveStockAtomically({
        productId,
        variantSku: "NON-EXISTENT-SKU",
        quantity: 1,
        idempotencyKey: `it-wrong-${Date.now()}`,
      }),
    ).rejects.toMatchObject({ code: "VARIANT_NOT_FOUND" });

    await expect(
      reserveStockAtomically({
        productId,
        variantSku: skuInactive,
        quantity: 1,
        idempotencyKey: `it-inactive-${Date.now()}`,
      }),
    ).rejects.toMatchObject({ code: "VARIANT_INACTIVE" });

    const ledgerCount = await InventoryLedgerModel.countDocuments({ productId });
    expect(ledgerCount).toBe(0);
  });

  it("rolls back reservation, release, and confirmation when transaction aborts", async () => {
    const { productId, skuActive } = await createVariantProduct({ stock: 2 });

    // 1. Reservation rollback
    const resSession = await mongoose.startSession();
    try {
      await expect(
        resSession.withTransaction(async () => {
          await reserveStockAtomically({
            productId,
            variantSku: skuActive,
            quantity: 1,
            idempotencyKey: `it-rb-res-${Date.now()}`,
            session: resSession,
          });
          throw new Error("FORCED_RESERVE_ROLLBACK");
        }),
      ).rejects.toThrow("FORCED_RESERVE_ROLLBACK");
    } finally {
      await resSession.endSession();
    }

    let prod = await ProductModel.findById(productId).lean<IProduct>();
    expect(prod?.variants.find((v) => v.sku === skuActive)?.reservedQuantity).toBe(0);
    expect(await InventoryReservationModel.countDocuments({ productId })).toBe(0);
    expect(await InventoryLedgerModel.countDocuments({ productId })).toBe(0);

    // Create a committed reservation for release & confirm rollback tests
    const committed = await reserveStockAtomically({
      productId,
      variantSku: skuActive,
      quantity: 1,
      idempotencyKey: `it-rb-base-${Date.now()}`,
    });

    // 2. Release rollback
    const relSession = await mongoose.startSession();
    try {
      await expect(
        relSession.withTransaction(async () => {
          await releaseReservationOnce(String(committed._id), "RELEASED", relSession, "it-test");
          throw new Error("FORCED_RELEASE_ROLLBACK");
        }),
      ).rejects.toThrow("FORCED_RELEASE_ROLLBACK");
    } finally {
      await relSession.endSession();
    }

    expect((await InventoryReservationModel.findById(committed._id).lean())?.status).toBe("ACTIVE");
    prod = await ProductModel.findById(productId).lean<IProduct>();
    expect(prod?.variants.find((v) => v.sku === skuActive)?.reservedQuantity).toBe(1);

    // 3. Confirmation rollback
    const cnfSession = await mongoose.startSession();
    try {
      await expect(
        cnfSession.withTransaction(async () => {
          await confirmReservationOnce(String(committed._id), cnfSession, "it-test");
          throw new Error("FORCED_CONFIRM_ROLLBACK");
        }),
      ).rejects.toThrow("FORCED_CONFIRM_ROLLBACK");
    } finally {
      await cnfSession.endSession();
    }

    expect((await InventoryReservationModel.findById(committed._id).lean())?.status).toBe("ACTIVE");
    prod = await ProductModel.findById(productId).lean<IProduct>();
    const v = prod?.variants.find((item) => item.sku === skuActive);
    expect(v?.stock).toBe(2);
    expect(v?.reservedQuantity).toBe(1);

    // 4. Duplicate confirmation and exact-once ledger
    expect(await confirmReservationOnce(String(committed._id), undefined, "it-test")).toBe(true);
    expect(await confirmReservationOnce(String(committed._id), undefined, "it-test")).toBe(false);

    prod = await ProductModel.findById(productId).lean<IProduct>();
    const vFinal = prod?.variants.find((item) => item.sku === skuActive);
    expect(vFinal?.stock).toBe(1);
    expect(vFinal?.reservedQuantity).toBe(0);

    const ledger = await InventoryLedgerModel.find({ reservationId: committed._id }).lean();
    expect(ledger.map((e) => e.movementType).sort()).toEqual(["confirm", "reserve"]);
  });

  it("handles expireReservationOnce and concurrent payment vs cancellation safely", async () => {
    const { productId, skuActive } = await createVariantProduct({ stock: 2 });

    // Expire flow
    const rExp = await reserveStockAtomically({
      productId,
      variantSku: skuActive,
      quantity: 1,
      idempotencyKey: `it-exp-${Date.now()}`,
    });
    expect(await expireReservationOnce(String(rExp._id), undefined, "expiry-job")).toBe(true);
    expect(await expireReservationOnce(String(rExp._id), undefined, "expiry-job")).toBe(false);

    // Order cancellation rollback + concurrent payment vs cancellation
    const rOrd = await reserveStockAtomically({
      productId,
      variantSku: skuActive,
      quantity: 1,
      idempotencyKey: `it-ord-${Date.now()}`,
    });

    const [order] = await OrderModel.create([
      {
        orderNumber: `ME-IT-${Date.now()}`,
        userId: "it-user-1",
        items: [
          {
            productId: new mongoose.Types.ObjectId(productId),
            variantSku: skuActive,
            name: "IT Variant Kurta",
            size: "M",
            color: "Maroon",
            quantity: 1,
            unitPrice: 2499,
            taxRate: 12,
          },
        ],
        shippingAddress: {
          fullName: "Test User",
          phone: "9876543210",
          line1: "123 Test Street",
          city: "Jaipur",
          state: "Rajasthan",
          pincode: "302001",
          country: "IN",
        },
        subtotal: 2499,
        discount: 0,
        taxAmount: 299.88,
        shippingCost: 0,
        total: 2798.88,
        currency: "INR",
        paymentMethod: "razorpay",
        orderStatus: "PENDING_PAYMENT",
        paymentStatus: "pending",
        statusHistory: [{ from: "NONE", to: "PENDING_PAYMENT", actorId: "it-user-1", reason: "IT order", at: new Date() }],
      },
    ]);
    createdOrderIds.push(String(order._id));
    await InventoryReservationModel.updateOne({ _id: rOrd._id }, { $set: { orderId: order._id } });

    // Order cancellation transaction rollback
    const cancelRbSession = await mongoose.startSession();
    try {
      await expect(
        cancelRbSession.withTransaction(async () => {
          await OrderModel.updateOne(
            { _id: order._id, orderStatus: "PENDING_PAYMENT" },
            { $set: { orderStatus: "CANCELLED" } },
            { session: cancelRbSession },
          );
          await releaseReservationOnce(String(rOrd._id), "RELEASED", cancelRbSession, "it-user-1");
          throw new Error("FORCED_CANCEL_ROLLBACK");
        }),
      ).rejects.toThrow("FORCED_CANCEL_ROLLBACK");
    } finally {
      await cancelRbSession.endSession();
    }

    expect((await OrderModel.findById(order._id).lean())?.orderStatus).toBe("PENDING_PAYMENT");
    expect((await InventoryReservationModel.findById(rOrd._id).lean())?.status).toBe("ACTIVE");

    // Concurrent confirm (payment) vs release (cancellation): exactly one wins
    const race = await Promise.all([
      confirmReservationOnce(String(rOrd._id), undefined, "payment-verify"),
      releaseReservationOnce(String(rOrd._id), "RELEASED", undefined, "order-cancel"),
    ]);
    expect(race.filter(Boolean).length).toBe(1);
    expect(race.filter((x) => !x).length).toBe(1);
  });

  it("preserves product-level stock handling for products without variants", async () => {
    const { productId, sku } = await createBaseProduct(1);
    const r = await reserveStockAtomically({
      productId,
      variantSku: sku,
      quantity: 1,
      idempotencyKey: `it-base-res-${Date.now()}`,
    });
    expect(await confirmReservationOnce(String(r._id), undefined, "it-test")).toBe(true);

    const after = await ProductModel.findById(productId).lean<{ stock: number; reservedQuantity: number }>();
    expect(after?.stock).toBe(0);
    expect(after?.reservedQuantity).toBe(0);
  });

  it("enforces reservation idempotency and rejects mismatched reuse of the same key", async () => {
    const { productId, skuActive } = await createVariantProduct({ stock: 3 });
    const other = await createVariantProduct({ stock: 3 });
    const idemKey = `it-idem-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;

    const first = await reserveStockAtomically({
      productId,
      variantSku: skuActive,
      quantity: 1,
      idempotencyKey: idemKey,
    });

    // Same key and same payload -> returns same reservation
    const replay = await reserveStockAtomically({
      productId,
      variantSku: skuActive,
      quantity: 1,
      idempotencyKey: idemKey,
    });
    expect(String(replay._id)).toBe(String(first._id));

    // Same key with different SKU -> conflict
    await expect(
      reserveStockAtomically({
        productId,
        variantSku: "DIFFERENT-SKU",
        quantity: 1,
        idempotencyKey: idemKey,
      }),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_KEY_MISMATCH" });

    // Same key with different quantity -> conflict
    await expect(
      reserveStockAtomically({
        productId,
        variantSku: skuActive,
        quantity: 2,
        idempotencyKey: idemKey,
      }),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_KEY_MISMATCH" });

    // Same key with different product -> conflict
    await expect(
      reserveStockAtomically({
        productId: other.productId,
        variantSku: skuActive,
        quantity: 1,
        idempotencyKey: idemKey,
      }),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_KEY_MISMATCH" });

    // Only one unit reserved, no extra ledger entries
    const prod = await ProductModel.findById(productId).lean<IProduct>();
    expect(prod?.variants.find((v) => v.sku === skuActive)?.reservedQuantity).toBe(1);
    const ledger = await InventoryLedgerModel.find({ reservationId: first._id }).lean();
    expect(ledger.length).toBe(1);
  });
});
