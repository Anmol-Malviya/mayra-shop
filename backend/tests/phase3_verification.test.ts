import crypto from "node:crypto";
import http from "node:http";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyToken: vi.fn(),
  adminFindOne: vi.fn(),
  userFindOne: vi.fn(),
  productFindById: vi.fn(),
  productUpdateOne: vi.fn(),
  orderFindById: vi.fn(),
  orderUpdateOne: vi.fn(),
  paymentFindById: vi.fn(),
  paymentFindOne: vi.fn(),
  paymentUpdateOne: vi.fn(),
  refundFindOne: vi.fn(),
  refundFind: vi.fn(),
  refundCreate: vi.fn(),
  refundFindByIdAndUpdate: vi.fn(),
  refundFindOneAndUpdate: vi.fn(),
  returnFind: vi.fn(),
  returnCreate: vi.fn(),
  returnFindOneAndUpdate: vi.fn(),
  ledgerCreate: vi.fn(),
  auditCreate: vi.fn(),
  shipmentFindOne: vi.fn(),
  webhookCreate: vi.fn(),
  webhookFindOneAndUpdate: vi.fn(),
  webhookUpdateOne: vi.fn(),
  notificationCreate: vi.fn(),
  notificationFind: vi.fn(),
  notificationUpdateOne: vi.fn(),
  jobCreate: vi.fn(),
  jobFindByIdAndUpdate: vi.fn(),
  razorpayRefund: vi.fn(),
}));

vi.mock("@clerk/backend", () => ({
  verifyToken: mocks.verifyToken,
}));

vi.mock("razorpay", () => ({
  default: class MockRazorpay {
    payments = { refund: mocks.razorpayRefund };
  },
}));

vi.mock("../src/config/env.js", async () => {
  const actual = await vi.importActual<typeof import("../src/config/env.js")>("../src/config/env.js");
  return {
    ...actual,
    env: {
      ...actual.env,
      CLERK_SECRET_KEY: "sk_test_mock",
      RAZORPAY_KEY_ID: "rzp_test_mock",
      RAZORPAY_KEY_SECRET: "rzp_secret_mock",
      RAZORPAY_WEBHOOK_SECRET: "whsec_test_rzp",
      RETURN_WINDOW_DAYS: 7,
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
  ProductModel: { findById: mocks.productFindById, updateOne: mocks.productUpdateOne },
}));
vi.mock("../src/modules/orders/order.model.js", () => ({
  OrderModel: { findById: mocks.orderFindById, updateOne: mocks.orderUpdateOne },
}));
vi.mock("../src/modules/payments/payment.model.js", () => ({
  PaymentModel: {
    findById: mocks.paymentFindById,
    findOne: mocks.paymentFindOne,
    updateOne: mocks.paymentUpdateOne,
  },
}));
vi.mock("../src/modules/payments/refund.model.js", () => ({
  RefundModel: {
    findOne: mocks.refundFindOne,
    find: mocks.refundFind,
    create: mocks.refundCreate,
    findByIdAndUpdate: mocks.refundFindByIdAndUpdate,
    findOneAndUpdate: mocks.refundFindOneAndUpdate,
  },
}));
vi.mock("../src/modules/returns/returnRequest.model.js", () => ({
  ReturnRequestModel: {
    find: mocks.returnFind,
    create: mocks.returnCreate,
    findOneAndUpdate: mocks.returnFindOneAndUpdate,
  },
}));
vi.mock("../src/modules/inventory/inventoryLedger.model.js", () => ({
  InventoryLedgerModel: { create: mocks.ledgerCreate },
}));
vi.mock("../src/modules/audit/auditLog.model.js", () => ({
  AuditLogModel: { create: mocks.auditCreate },
}));
vi.mock("../src/modules/shipping/shipment.model.js", () => ({
  ShipmentModel: { findOne: mocks.shipmentFindOne },
}));
vi.mock("../src/modules/payments/webhookEvent.model.js", () => ({
  WebhookEventModel: {
    create: mocks.webhookCreate,
    findOneAndUpdate: mocks.webhookFindOneAndUpdate,
    updateOne: mocks.webhookUpdateOne,
  },
}));
vi.mock("../src/modules/notifications/notification.model.js", () => ({
  NotificationModel: {
    create: mocks.notificationCreate,
    find: mocks.notificationFind,
    updateOne: mocks.notificationUpdateOne,
  },
}));
vi.mock("../src/modules/jobs/scheduledJobRun.model.js", () => ({
  ScheduledJobRunModel: {
    create: mocks.jobCreate,
    findByIdAndUpdate: mocks.jobFindByIdAndUpdate,
  },
}));

import { createApp } from "../src/app.js";
import { restockApprovedReturn } from "../src/modules/returns/return.routes.js";
import { runNotificationWorker } from "../src/modules/jobs/workers/notification.worker.js";

function leanChain<T>(value: T) {
  const chain: any = {
    lean: vi.fn().mockResolvedValue(value),
    session: vi.fn().mockImplementation(() => chain),
    select: vi.fn().mockImplementation(() => chain),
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

describe("Phase 3 verification suite", () => {
  let server: http.Server;
  let baseUrl: string;

  const ownerId = new mongoose.Types.ObjectId().toString();
  const otherUserId = new mongoose.Types.ObjectId().toString();
  const financeAdminId = new mongoose.Types.ObjectId().toString();
  const orderId = new mongoose.Types.ObjectId().toString();
  const paymentId = new mongoose.Types.ObjectId().toString();
  const productId = new mongoose.Types.ObjectId().toString();
  const returnId = new mongoose.Types.ObjectId().toString();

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
    mocks.auditCreate.mockResolvedValue({});
    mocks.notificationCreate.mockResolvedValue({});
    mocks.paymentUpdateOne.mockResolvedValue({});
    mocks.orderUpdateOne.mockResolvedValue({});
  });

  function mockFinanceAdmin() {
    mocks.verifyToken.mockResolvedValue({ sub: "clerk_finance" });
    mocks.adminFindOne.mockReturnValue(
      populateLeanChain({
        _id: new mongoose.Types.ObjectId(financeAdminId),
        clerkUserId: "clerk_finance",
        status: "active",
        roleIds: [{ name: "finance_manager", permissions: [] }],
      }),
    );
    mocks.userFindOne.mockReturnValue(leanChain(null));
  }

  function mockCustomer(id: string) {
    mocks.verifyToken.mockResolvedValue({ sub: `clerk_${id}` });
    mocks.adminFindOne.mockReturnValue(populateLeanChain(null));
    mocks.userFindOne.mockReturnValue(
      leanChain({ _id: new mongoose.Types.ObjectId(id), clerkUserId: `clerk_${id}`, status: "active" }),
    );
  }

  async function reqJson(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (!headers.has("authorization")) headers.set("authorization", "Bearer valid-jwt");
    if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
    const body = (await res.json()) as Record<string, any>;
    return { status: res.status, body };
  }

  it("TC-019: handles partial + full refunds, rejects excess refund (422), and replays idempotently", async () => {
    mockFinanceAdmin();

    const paymentDoc = {
      _id: new mongoose.Types.ObjectId(paymentId),
      orderId: new mongoose.Types.ObjectId(orderId),
      userId: ownerId,
      provider: "razorpay",
      providerPaymentId: "pay_rzp_1",
      amountMinor: 100000,
      currency: "INR",
      status: "captured",
    };
    mocks.paymentFindById.mockReturnValue(leanChain(paymentDoc));

    // Partial refund: 40000 / 100000
    mocks.refundFindOne.mockReturnValueOnce(leanChain(null));
    mocks.refundFind.mockReturnValueOnce(leanChain([]));
    const r1Id = new mongoose.Types.ObjectId();
    mocks.refundCreate.mockResolvedValueOnce([{ _id: r1Id, amountMinor: 40000, status: "pending" }]);
    mocks.razorpayRefund.mockResolvedValueOnce({ id: "rfnd_1", status: "processed" });
    mocks.refundFindByIdAndUpdate.mockReturnValueOnce(
      leanChain({ _id: r1Id, providerRefundId: "rfnd_1", amountMinor: 40000, status: "processed" }),
    );

    const partialRes = await reqJson("/api/v1/refunds", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-rfnd-001" },
      body: JSON.stringify({ paymentId, amountMinor: 40000, reason: "Partial return" }),
    });
    expect(partialRes.status).toBe(201);
    expect(mocks.orderUpdateOne).toHaveBeenCalledWith(
      { _id: paymentDoc.orderId },
      { $set: { paymentStatus: "partially_refunded" } },
    );

    // Excess refund: 40000 already refunded + 70000 requested > 100000 -> 422 EXCESS_REFUND
    mocks.refundFindOne.mockReturnValueOnce(leanChain(null));
    mocks.refundFind.mockReturnValueOnce(leanChain([{ amountMinor: 40000 }]));
    const excessRes = await reqJson("/api/v1/refunds", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-rfnd-excess" },
      body: JSON.stringify({ paymentId, amountMinor: 70000, reason: "Too high" }),
    });
    expect(excessRes.status).toBe(422);
    expect(excessRes.body.error.code).toBe("EXCESS_REFUND");

    // Full remaining refund: 40000 + 60000 === 100000 -> refunded
    mocks.refundFindOne.mockReturnValueOnce(leanChain(null));
    mocks.refundFind.mockReturnValueOnce(leanChain([{ amountMinor: 40000 }]));
    const r2Id = new mongoose.Types.ObjectId();
    mocks.refundCreate.mockResolvedValueOnce([{ _id: r2Id, amountMinor: 60000, status: "pending" }]);
    mocks.razorpayRefund.mockResolvedValueOnce({ id: "rfnd_2", status: "processed" });
    mocks.refundFindByIdAndUpdate.mockReturnValueOnce(
      leanChain({ _id: r2Id, providerRefundId: "rfnd_2", amountMinor: 60000, status: "processed" }),
    );
    const fullRes = await reqJson("/api/v1/refunds", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-rfnd-002" },
      body: JSON.stringify({ paymentId, amountMinor: 60000, reason: "Remaining refund" }),
    });
    expect(fullRes.status).toBe(201);
    expect(mocks.orderUpdateOne).toHaveBeenCalledWith(
      { _id: paymentDoc.orderId },
      { $set: { paymentStatus: "refunded" } },
    );
    expect(mocks.razorpayRefund).toHaveBeenCalledTimes(2);

    // Replay same Idempotency-Key -> original refund, Razorpay NOT called again
    mocks.refundFindOne.mockReturnValueOnce(
      leanChain({ _id: r1Id, providerRefundId: "rfnd_1", amountMinor: 40000, status: "processed" }),
    );
    const replayRes = await reqJson("/api/v1/refunds", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-rfnd-001" },
      body: JSON.stringify({ paymentId, amountMinor: 40000, reason: "Partial return" }),
    });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.meta.idempotentReplay).toBe(true);
    expect(mocks.razorpayRefund).toHaveBeenCalledTimes(2);
  });

  it("handles refund.processed webhook cleanly and is idempotent on replay", async () => {
    const body = JSON.stringify({
      event: "refund.processed",
      payload: {
        refund: { entity: { id: "rfnd_wh_1", payment_id: "pay_wh_1", amount: 50000, status: "processed" } },
      },
    });
    const sig = crypto.createHmac("sha256", "whsec_test_rzp").update(body).digest("hex");

    mocks.webhookCreate.mockResolvedValueOnce({});
    mocks.webhookUpdateOne.mockResolvedValue({});
    mocks.paymentFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(paymentId),
        orderId: new mongoose.Types.ObjectId(orderId),
        userId: ownerId,
        amountMinor: 100000,
        status: "partially_refunded",
      }),
    );
    mocks.refundFindOneAndUpdate.mockResolvedValueOnce({
      _id: new mongoose.Types.ObjectId(),
      amountMinor: 50000,
      status: "processed",
    });
    mocks.refundFind.mockReturnValue(leanChain([{ amountMinor: 50000 }]));

    const first = await fetch(`${baseUrl}/api/v1/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": "evt_rfnd_1",
      },
      body,
    });
    expect(first.status).toBe(200);
    expect(mocks.refundFindOneAndUpdate).toHaveBeenCalledTimes(1);

    // Duplicate replay
    mocks.webhookCreate.mockRejectedValueOnce(Object.assign(new Error("dup"), { code: 11000 }));
    mocks.webhookFindOneAndUpdate.mockReturnValueOnce(leanChain(null));
    const second = await fetch(`${baseUrl}/api/v1/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": "evt_rfnd_1",
      },
      body,
    });
    expect(second.status).toBe(200);
    expect(((await second.json()) as any).data.duplicate).toBe(true);
    expect(mocks.refundFindOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  it("blocks cross-user returns (403), excessive return quantity (422), and restocks once", async () => {
    const deliveredOrder = {
      _id: new mongoose.Types.ObjectId(orderId),
      userId: ownerId,
      orderStatus: "DELIVERED",
      items: [
        {
          productId: new mongoose.Types.ObjectId(productId),
          variantSku: "KURTA-M",
          quantity: 2,
          unitPrice: 1000,
          unitPriceMinor: 100000,
        },
      ],
      statusHistory: [{ from: "SHIPPED", to: "DELIVERED", at: new Date() }],
    };
    mocks.orderFindById.mockReturnValue(leanChain(deliveredOrder));

    // Another customer -> 403
    mockCustomer(otherUserId);
    const crossUserRes = await reqJson(`/api/v1/orders/${orderId}/returns`, {
      method: "POST",
      body: JSON.stringify({ items: [{ variantSku: "KURTA-M", quantity: 1 }], reason: "Size issue" }),
    });
    expect(crossUserRes.status).toBe(403);

    // Owner requesting qty 3 when only 2 ordered -> 422
    mockCustomer(ownerId);
    mocks.returnFind.mockReturnValue(leanChain([]));
    const overQtyRes = await reqJson(`/api/v1/orders/${orderId}/returns`, {
      method: "POST",
      body: JSON.stringify({ items: [{ variantSku: "KURTA-M", quantity: 3 }], reason: "Too many" }),
    });
    expect(overQtyRes.status).toBe(422);
    expect(overQtyRes.body.error.code).toBe("INVALID_RETURN_QUANTITY");

    // Restock hook increments stock & creates 1 ledger entry; replay is no-op
    mocks.returnFindOneAndUpdate
      .mockReturnValueOnce(
        leanChain({
          _id: new mongoose.Types.ObjectId(returnId),
          orderId: new mongoose.Types.ObjectId(orderId),
          items: [
            {
              productId: new mongoose.Types.ObjectId(productId),
              variantSku: "KURTA-M",
              quantity: 1,
              unitPriceMinor: 100000,
              restockable: true,
            },
          ],
        }),
      )
      .mockReturnValueOnce(leanChain(null));
    mocks.productFindById.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(productId),
        variants: [{ sku: "KURTA-M", stock: 5, reservedQuantity: 0 }],
      }),
    );
    mocks.productUpdateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    mocks.ledgerCreate.mockResolvedValue([]);

    const r1 = await restockApprovedReturn(returnId, financeAdminId);
    const r2 = await restockApprovedReturn(returnId, financeAdminId);
    expect(r1.restockedItems).toBe(1);
    expect(r2.restockedItems).toBe(0);
    expect(mocks.productUpdateOne).toHaveBeenCalledWith(
      expect.objectContaining({ "variants.sku": "KURTA-M" }),
      { $inc: { "variants.$.stock": 1 } },
      expect.anything(),
    );
    expect(mocks.ledgerCreate).toHaveBeenCalledTimes(1);
    expect(mocks.ledgerCreate).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          movementType: "return_restock",
          idempotencyKey: `return_restock:${returnId}:KURTA-M`,
        }),
      ],
      expect.anything(),
    );
  });

  it("blocks cross-user shipment reads (403) and marks failed notifications for retry without affecting orders", async () => {
    mocks.orderFindById.mockReturnValue(
      leanChain({ _id: new mongoose.Types.ObjectId(orderId), userId: ownerId }),
    );
    mockCustomer(otherUserId);
    const shipRes = await reqJson(`/api/v1/orders/${orderId}/shipment`);
    expect(shipRes.status).toBe(403);
    expect(shipRes.body.error.code).toBe("FORBIDDEN");

    // Notification worker failure schedules retry and does not mutate OrderModel
    mocks.jobCreate.mockResolvedValue({ _id: new mongoose.Types.ObjectId(), status: "running" });
    mocks.jobFindByIdAndUpdate.mockReturnValue(leanChain({ status: "completed" }));
    const notifId = new mongoose.Types.ObjectId();
    mocks.notificationFind.mockReturnValue(
      leanChain([
        {
          _id: notifId,
          userId: ownerId,
          channel: "email",
          type: "order_confirmed",
          template: "order_confirmed",
          status: "pending",
          attempts: 0,
        },
      ]),
    );
    mocks.notificationUpdateOne.mockResolvedValue({});

    const failingProvider = {
      providerName: "failing_stub",
      send: vi.fn().mockRejectedValue(new Error("SMTP timeout")),
    };

    await runNotificationWorker(10, failingProvider);

    expect(mocks.notificationUpdateOne).toHaveBeenCalledWith(
      { _id: notifId },
      {
        $set: expect.objectContaining({
          status: "failed",
          attempts: 1,
          lastError: "SMTP timeout",
          nextRetryAt: expect.any(Date),
        }),
      },
    );
    expect(mocks.orderUpdateOne).not.toHaveBeenCalled();
  });
});
