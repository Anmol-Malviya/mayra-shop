import crypto from "node:crypto";
import http from "node:http";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyToken: vi.fn(),
  adminFindOne: vi.fn(),
  userFindOne: vi.fn(),
  productFindOne: vi.fn(),
  productFindById: vi.fn(),
  productUpdateOne: vi.fn(),
  cartFindOne: vi.fn(),
  couponFindOne: vi.fn(),
  couponFindOneAndUpdate: vi.fn(),
  couponUpdateOne: vi.fn(),
  redemptionCountDocuments: vi.fn(),
  redemptionCreate: vi.fn(),
  redemptionFindOneAndUpdate: vi.fn(),
  orderCreate: vi.fn(),
  orderFindById: vi.fn(),
  orderFindOne: vi.fn(),
  orderFindOneAndUpdate: vi.fn(),
  idemFindOne: vi.fn(),
  idemCreate: vi.fn(),
  idemUpdateOne: vi.fn(),
  reservationFind: vi.fn(),
  reservationFindOne: vi.fn(),
  reservationFindOneAndUpdate: vi.fn(),
  reservationCreate: vi.fn(),
  reservationUpdateMany: vi.fn(),
  reservationCountDocuments: vi.fn(),
  ledgerCreate: vi.fn(),
  jobCreate: vi.fn(),
  jobFindByIdAndUpdate: vi.fn(),
  webhookCreate: vi.fn(),
  webhookFindOneAndUpdate: vi.fn(),
  webhookUpdateOne: vi.fn(),
  paymentFindOneAndUpdate: vi.fn(),
  notificationCreate: vi.fn(),
  startSession: vi.fn(),
}));

vi.mock("@clerk/backend", () => ({
  verifyToken: mocks.verifyToken,
}));

vi.mock("../src/config/env.js", async () => {
  const actual = await vi.importActual<typeof import("../src/config/env.js")>("../src/config/env.js");
  return {
    ...actual,
    env: {
      ...actual.env,
      CLERK_SECRET_KEY: "sk_test_mock_secret",
      RAZORPAY_WEBHOOK_SECRET: "whsec_test_rzp",
      COD_ENABLED: false,
    },
  };
});

vi.mock("../src/modules/users/adminUser.model.js", () => ({
  AdminUserModel: { findOne: mocks.adminFindOne },
}));

vi.mock("../src/modules/users/user.model.js", () => ({
  UserModel: { findOne: mocks.userFindOne },
}));

vi.mock("../src/modules/products/product.model.js", () => ({
  ProductModel: {
    findOne: mocks.productFindOne,
    findById: mocks.productFindById,
    updateOne: mocks.productUpdateOne,
  },
}));

vi.mock("../src/modules/cart/cart.model.js", () => ({
  CartModel: { findOne: mocks.cartFindOne },
}));

vi.mock("../src/modules/coupons/coupon.model.js", () => ({
  CouponModel: {
    findOne: mocks.couponFindOne,
    findOneAndUpdate: mocks.couponFindOneAndUpdate,
    updateOne: mocks.couponUpdateOne,
  },
}));

vi.mock("../src/modules/coupons/couponRedemption.model.js", () => ({
  CouponRedemptionModel: {
    countDocuments: mocks.redemptionCountDocuments,
    create: mocks.redemptionCreate,
    findOneAndUpdate: mocks.redemptionFindOneAndUpdate,
  },
  releaseCouponRedemptionForOrder: async (
    orderId: mongoose.Types.ObjectId | string,
    session?: mongoose.ClientSession,
  ) => {
    const released = await mocks.redemptionFindOneAndUpdate(
      { orderId, status: "redeemed" },
      { $set: { status: "released", releasedAt: new Date() } },
      { new: true, session },
    );
    if (!released) return false;
    await mocks.couponUpdateOne(
      { _id: released.couponId, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } },
      { session },
    );
    return true;
  },
}));

vi.mock("../src/modules/orders/order.model.js", () => ({
  OrderModel: {
    create: mocks.orderCreate,
    findById: mocks.orderFindById,
    findOne: mocks.orderFindOne,
    findOneAndUpdate: mocks.orderFindOneAndUpdate,
  },
}));

vi.mock("../src/modules/orders/idempotency.model.js", async () => {
  const actual = await vi.importActual<typeof import("../src/modules/orders/idempotency.model.js")>(
    "../src/modules/orders/idempotency.model.js",
  );
  return {
    ...actual,
    IdempotencyRecordModel: {
      findOne: mocks.idemFindOne,
      create: mocks.idemCreate,
      updateOne: mocks.idemUpdateOne,
    },
  };
});

vi.mock("../src/modules/inventory/reservation.model.js", () => ({
  InventoryReservationModel: {
    find: mocks.reservationFind,
    findOne: mocks.reservationFindOne,
    findOneAndUpdate: mocks.reservationFindOneAndUpdate,
    create: mocks.reservationCreate,
    updateMany: mocks.reservationUpdateMany,
    countDocuments: mocks.reservationCountDocuments,
  },
}));

vi.mock("../src/modules/inventory/inventoryLedger.model.js", () => ({
  InventoryLedgerModel: {
    create: mocks.ledgerCreate,
  },
}));

vi.mock("../src/modules/jobs/scheduledJobRun.model.js", () => ({
  ScheduledJobRunModel: {
    create: mocks.jobCreate,
    findByIdAndUpdate: mocks.jobFindByIdAndUpdate,
  },
}));

vi.mock("../src/modules/payments/webhookEvent.model.js", () => ({
  WebhookEventModel: {
    create: mocks.webhookCreate,
    findOneAndUpdate: mocks.webhookFindOneAndUpdate,
    updateOne: mocks.webhookUpdateOne,
  },
}));

vi.mock("../src/modules/payments/payment.model.js", () => ({
  PaymentModel: {
    findOneAndUpdate: mocks.paymentFindOneAndUpdate,
  },
}));

vi.mock("../src/modules/notifications/notification.model.js", () => ({
  NotificationModel: {
    create: mocks.notificationCreate,
  },
}));

import { createApp } from "../src/app.js";
import { runReservationExpiryWorker } from "../src/modules/jobs/workers/reservationExpiry.worker.js";

function leanChain<T>(value: T) {
  const chain: any = {
    lean: vi.fn().mockResolvedValue(value),
    session: vi.fn().mockImplementation(() => chain),
    sort: vi.fn().mockImplementation(() => chain),
    limit: vi.fn().mockImplementation(() => chain),
  };
  return chain;
}

function populateLeanChain<T>(value: T) {
  return {
    populate: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(value),
    }),
  };
}

function countChain(value: number) {
  const chain: any = {
    session: vi.fn().mockImplementation(() => chain),
    then: (onFulfilled: (v: number) => any, onRejected?: (e: any) => any) =>
      Promise.resolve(value).then(onFulfilled, onRejected),
  };
  return chain;
}

describe("Phase 2 verification suite", () => {
  let server: http.Server;
  let baseUrl: string;

  const userId = new mongoose.Types.ObjectId().toString();
  const productId = new mongoose.Types.ObjectId().toString();
  const couponId = new mongoose.Types.ObjectId().toString();
  const orderId = new mongoose.Types.ObjectId().toString();
  const reservationId = new mongoose.Types.ObjectId().toString();

  const publishedProduct = {
    _id: new mongoose.Types.ObjectId(productId),
    name: "Banarasi Silk Kurta",
    slug: "banarasi-silk-kurta",
    categorySlug: "kurtas",
    status: "published",
    basePrice: 2000,
    basePriceMinor: 200000,
    taxRate: 12,
    stock: 10,
    reservedQuantity: 0,
    variants: [
      {
        sku: "KURTA-RED-M",
        size: "M",
        color: "Red",
        priceOverride: 2000,
        priceOverrideMinor: 200000,
        stock: 10,
        reservedQuantity: 0,
        isActive: true,
      },
    ],
  };

  beforeAll(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("Failed to bind server");
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(mongoose, "startSession").mockResolvedValue({
      withTransaction: async (fn: () => Promise<any>) => fn(),
      endSession: async () => undefined,
    } as any);

    mocks.verifyToken.mockResolvedValue({ sub: "clerk_cust_1" });
    mocks.adminFindOne.mockReturnValue(populateLeanChain(null));
    mocks.userFindOne.mockReturnValue(
      leanChain({ _id: new mongoose.Types.ObjectId(userId), clerkUserId: "clerk_cust_1", status: "active" }),
    );
    mocks.productFindOne.mockReturnValue(leanChain(publishedProduct));
    mocks.productFindById.mockReturnValue(leanChain(publishedProduct));
  });

  async function reqJson(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (!headers.has("authorization")) headers.set("authorization", "Bearer valid-jwt");
    if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
    const body = (await res.json()) as Record<string, any>;
    return { status: res.status, body };
  }

  it("TC-007/008: validates active coupon and rejects expired, inactive, below-min, and over-perUserLimit coupons", async () => {
    const validItems = [{ productId, variantSku: "KURTA-RED-M", quantity: 1 }];

    // Valid percentage coupon
    mocks.couponFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(couponId),
        code: "SAVE20",
        discountType: "percentage",
        discountValue: 20,
        minOrderValue: 1000,
        minOrderValueMinor: 100000,
        maxDiscount: 500,
        maxDiscountMinor: 50000,
        usageLimit: 10,
        perUserLimit: 1,
        usedCount: 0,
        stackable: false,
        isActive: true,
      }),
    );
    mocks.redemptionCountDocuments.mockReturnValue(countChain(0));

    const validRes = await reqJson("/api/v1/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code: "SAVE20", items: validItems }),
    });
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.valid).toBe(true);
    expect(validRes.body.data.discountAmountMinor).toBe(40000);
    expect(validRes.body.data.currency).toBe("INR");

    // Expired coupon
    mocks.couponFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(couponId),
        code: "OLD10",
        discountType: "percentage",
        discountValue: 10,
        minOrderValue: 0,
        usedCount: 0,
        isActive: true,
        validUntil: new Date("2020-01-01"),
      }),
    );
    const expiredRes = await reqJson("/api/v1/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code: "OLD10", items: validItems }),
    });
    expect(expiredRes.status).toBe(400);
    expect(expiredRes.body.error.code).toBe("COUPON_EXPIRED");

    // Inactive coupon
    mocks.couponFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(couponId),
        code: "OFF10",
        discountType: "percentage",
        discountValue: 10,
        minOrderValue: 0,
        usedCount: 0,
        isActive: false,
      }),
    );
    const inactiveRes = await reqJson("/api/v1/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code: "OFF10", items: validItems }),
    });
    expect(inactiveRes.status).toBe(404);
    expect(inactiveRes.body.error.code).toBe("COUPON_INVALID");

    // Below minOrderValue
    mocks.couponFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(couponId),
        code: "BIG5000",
        discountType: "fixed",
        discountValue: 500,
        discountValueMinor: 50000,
        minOrderValue: 5000,
        minOrderValueMinor: 500000,
        usedCount: 0,
        isActive: true,
      }),
    );
    const minRes = await reqJson("/api/v1/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code: "BIG5000", items: validItems }),
    });
    expect(minRes.status).toBe(400);
    expect(minRes.body.error.code).toBe("COUPON_MIN_ORDER_NOT_MET");

    // Over perUserLimit
    mocks.couponFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(couponId),
        code: "ONCE",
        discountType: "fixed",
        discountValue: 100,
        discountValueMinor: 10000,
        minOrderValue: 0,
        minOrderValueMinor: 0,
        perUserLimit: 1,
        usedCount: 1,
        isActive: true,
      }),
    );
    mocks.redemptionCountDocuments.mockReturnValue(countChain(1));
    const perUserRes = await reqJson("/api/v1/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code: "ONCE", items: validItems }),
    });
    expect(perUserRes.status).toBe(409);
    expect(perUserRes.body.error.code).toBe("COUPON_USER_LIMIT_REACHED");
  });

  it("handles two concurrent checkouts racing for usageLimit: 1 (1 succeeds, 1 gets 409 COUPON_EXHAUSTED)", async () => {
    let usedCount = 0;
    const usageLimit = 1;

    mocks.idemFindOne.mockReturnValue(leanChain(null));
    mocks.idemCreate.mockResolvedValue({});
    mocks.idemUpdateOne.mockResolvedValue({});
    mocks.reservationFindOne.mockReturnValue(leanChain(null));
    mocks.reservationCreate.mockImplementation(async (docs: any[]) => [
      { _id: new mongoose.Types.ObjectId(), ...docs[0] },
    ]);
    mocks.reservationUpdateMany.mockResolvedValue({});
    mocks.productUpdateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    mocks.ledgerCreate.mockResolvedValue([]);
    mocks.orderCreate.mockImplementation(async (docs: any[]) => [
      { _id: new mongoose.Types.ObjectId(), ...docs[0] },
    ]);

    mocks.couponFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(couponId),
        code: "FLASH1",
        discountType: "fixed",
        discountValue: 200,
        discountValueMinor: 20000,
        minOrderValue: 0,
        minOrderValueMinor: 0,
        usageLimit,
        usedCount: 0,
        isActive: true,
      }),
    );

    // Atomic compare-and-increment simulation
    mocks.couponFindOneAndUpdate.mockImplementation(async () => {
      if (usedCount < usageLimit) {
        usedCount += 1;
        return { _id: new mongoose.Types.ObjectId(couponId), code: "FLASH1", usedCount };
      }
      return null;
    });
    mocks.redemptionCreate.mockResolvedValue([{}]);

    const payload = (key: string) =>
      reqJson("/api/v1/orders", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: JSON.stringify({
          items: [{ productId, variantSku: "KURTA-RED-M", quantity: 1 }],
          shippingAddress: {
            fullName: "Asha Rao",
            phone: "9876543210",
            line1: "12 MG Road",
            city: "Mumbai",
            state: "Maharashtra",
            pincode: "400001",
            country: "IN",
          },
          couponCode: "FLASH1",
          paymentMethod: "razorpay",
        }),
      });

    const [res1, res2] = await Promise.all([payload("idem-race-key-001"), payload("idem-race-key-002")]);
    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const loser = res1.status === 409 ? res1 : res2;
    expect(loser.body.error.code).toBe("COUPON_EXHAUSTED");
    expect(mocks.redemptionCreate).toHaveBeenCalledTimes(1);
  });

  it("POST /api/v1/checkout/quote returns exact integer-paise totals without reserving stock or creating orders", async () => {
    mocks.couponFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(couponId),
        code: "FLAT500",
        discountType: "fixed",
        discountValue: 500,
        discountValueMinor: 50000,
        minOrderValue: 1000,
        minOrderValueMinor: 100000,
        usedCount: 0,
        isActive: true,
        stackable: false,
      }),
    );

    const res = await reqJson("/api/v1/checkout/quote", {
      method: "POST",
      body: JSON.stringify({
        items: [{ productId, variantSku: "KURTA-RED-M", quantity: 2 }],
        couponCode: "FLAT500",
        pincode: "400001",
      }),
    });

    expect(res.status).toBe(200);
    expect(res.body.data.canCheckout).toBe(true);
    expect(res.body.data.currency).toBe("INR");
    expect(res.body.data.subtotalMinor).toBe(400000);
    expect(res.body.data.discountMinor).toBe(50000);
    expect(res.body.data.taxableAmountMinor).toBe(350000);
    expect(res.body.data.taxAmountMinor).toBe(42000);
    expect(res.body.data.totalMinor).toBe(392000);
    expect(res.body.data.serviceability).toEqual({ pincode: "400001", serviceable: true });

    expect(mocks.productUpdateOne).not.toHaveBeenCalled();
    expect(mocks.reservationCreate).not.toHaveBeenCalled();
    expect(mocks.orderCreate).not.toHaveBeenCalled();
    expect(mocks.idemCreate).not.toHaveBeenCalled();
  });

  it("TC-016: expires past-due ACTIVE reservation, drops reservedQuantity, writes expire ledger, cancels order, and logs scheduledJobRuns", async () => {
    const expiredResObj = {
      _id: new mongoose.Types.ObjectId(reservationId),
      productId: new mongoose.Types.ObjectId(productId),
      variantSku: "KURTA-RED-M",
      quantity: 2,
      orderId: new mongoose.Types.ObjectId(orderId),
      status: "ACTIVE",
      expiresAt: new Date(Date.now() - 60_000),
    };
    const productWithReserved = {
      ...publishedProduct,
      variants: [{ ...publishedProduct.variants[0], reservedQuantity: 2 }],
    };

    mocks.jobCreate.mockResolvedValue({ _id: new mongoose.Types.ObjectId(), status: "running" });
    mocks.jobFindByIdAndUpdate.mockReturnValue(
      leanChain({ status: "completed", processedCount: 1, failedCount: 0 }),
    );
    mocks.reservationFind.mockReturnValue(leanChain([expiredResObj]));
    mocks.reservationFindOneAndUpdate.mockResolvedValue({ ...expiredResObj, status: "EXPIRED" });
    mocks.productFindById.mockReturnValue(leanChain(productWithReserved));
    mocks.productUpdateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    mocks.ledgerCreate.mockResolvedValue([]);
    mocks.reservationCountDocuments.mockResolvedValue(0);
    mocks.orderFindOneAndUpdate.mockResolvedValue({
      _id: new mongoose.Types.ObjectId(orderId),
      orderStatus: "CANCELLED",
    });
    mocks.redemptionFindOneAndUpdate.mockResolvedValue({
      couponId: new mongoose.Types.ObjectId(couponId),
      status: "released",
    });
    mocks.couponUpdateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });

    await runReservationExpiryWorker(50);

    expect(mocks.reservationFindOneAndUpdate).toHaveBeenCalledWith(
      { _id: reservationId, status: "ACTIVE" },
      { $set: { status: "EXPIRED" } },
      expect.anything(),
    );
    expect(mocks.productUpdateOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: expiredResObj.productId }),
      { $inc: { "variants.$.reservedQuantity": -2 } },
      expect.anything(),
    );
    expect(mocks.ledgerCreate).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          movementType: "expire",
          quantityDelta: -2,
          previousReserved: 2,
          newReserved: 0,
          actorId: "reservation_expiry_worker",
        }),
      ],
      expect.anything(),
    );
    expect(mocks.orderFindOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ orderStatus: "PENDING_PAYMENT" }),
      expect.objectContaining({ $set: { orderStatus: "CANCELLED" } }),
      expect.anything(),
    );
    expect(mocks.couponUpdateOne).toHaveBeenCalledWith(
      expect.objectContaining({ usedCount: { $gt: 0 } }),
      { $inc: { usedCount: -1 } },
      expect.anything(),
    );
    expect(mocks.jobCreate).toHaveBeenCalledWith(
      expect.objectContaining({ jobName: "reservation_expiry", status: "running" }),
    );
    expect(mocks.jobFindByIdAndUpdate).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        $set: expect.objectContaining({
          status: "completed",
          processedCount: 1,
          failedCount: 0,
        }),
      }),
      { new: true },
    );
  });

  it("reclaims failed/stale Razorpay webhook events and processes duplicates idempotently", async () => {
    const webhookBody = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_test_123",
            order_id: "order_rzp_123",
            amount: 392000,
            currency: "INR",
            status: "captured",
          },
        },
      },
    });
    const sig = crypto
      .createHmac("sha256", "whsec_test_rzp")
      .update(webhookBody)
      .digest("hex");

    const dupError = Object.assign(new Error("E11000 duplicate key"), { code: 11000 });
    mocks.webhookCreate.mockRejectedValue(dupError);

    // First retry: reclaim previously failed event
    mocks.webhookFindOneAndUpdate.mockReturnValueOnce(
      leanChain({ eventId: "evt_stale_1", status: "processing" }),
    );
    mocks.orderFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(orderId),
        razorpayOrderId: "order_rzp_123",
        total: 3920,
        totalMinor: 392000,
        currency: "INR",
        paymentStatus: "pending",
        orderStatus: "PENDING_PAYMENT",
      }),
    );
    mocks.orderFindOneAndUpdate.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(orderId),
        orderStatus: "CONFIRMED",
        paymentStatus: "captured",
      }),
    );
    mocks.reservationFind.mockReturnValue(leanChain([]));
    mocks.webhookUpdateOne.mockResolvedValue({});
    mocks.paymentFindOneAndUpdate.mockResolvedValue({});
    mocks.notificationCreate.mockResolvedValue({});

    const retryRes = await fetch(`${baseUrl}/api/v1/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": "evt_stale_1",
      },
      body: webhookBody,
    });
    expect(retryRes.status).toBe(200);
    expect(((await retryRes.json()) as any).data.received).toBe(true);
    expect(mocks.orderFindOneAndUpdate).toHaveBeenCalledTimes(1);

    // Second delivery: already processed, not reclaimed -> duplicate noop
    mocks.webhookFindOneAndUpdate.mockReturnValueOnce(leanChain(null));
    const dupRes = await fetch(`${baseUrl}/api/v1/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": "evt_stale_1",
      },
      body: webhookBody,
    });
    expect(dupRes.status).toBe(200);
    expect(((await dupRes.json()) as any).data.duplicate).toBe(true);
    // Order confirmation was NOT executed a second time
    expect(mocks.orderFindOneAndUpdate).toHaveBeenCalledTimes(1);
  });
});
