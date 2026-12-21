import http from "node:http";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyToken: vi.fn(),
  adminFindOne: vi.fn(),
  userFindOne: vi.fn(),
  productFind: vi.fn(),
  productFindById: vi.fn(),
  productUpdateOne: vi.fn(),
  ledgerFindOne: vi.fn(),
  ledgerCreate: vi.fn(),
  categoryFindById: vi.fn(),
  orderFind: vi.fn(),
  paymentFind: vi.fn(),
  refundFind: vi.fn(),
  auditCreate: vi.fn(),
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
      CLERK_SECRET_KEY: "sk_test_mock",
      CLOUDINARY_CLOUD_NAME: "demo",
      CLOUDINARY_API_KEY: "key_123",
      CLOUDINARY_API_SECRET: "secret_123",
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
    find: mocks.productFind,
    findById: mocks.productFindById,
    updateOne: mocks.productUpdateOne,
  },
}));
vi.mock("../src/modules/inventory/inventoryLedger.model.js", () => ({
  InventoryLedgerModel: {
    findOne: mocks.ledgerFindOne,
    create: mocks.ledgerCreate,
  },
}));
vi.mock("../src/modules/categories/category.model.js", () => ({
  CategoryModel: { findById: mocks.categoryFindById },
}));
vi.mock("../src/modules/orders/order.model.js", () => ({
  OrderModel: { find: mocks.orderFind },
}));
vi.mock("../src/modules/payments/payment.model.js", () => ({
  PaymentModel: { find: mocks.paymentFind },
}));
vi.mock("../src/modules/payments/refund.model.js", () => ({
  RefundModel: { find: mocks.refundFind },
}));
vi.mock("../src/modules/audit/auditLog.model.js", () => ({
  AuditLogModel: { create: mocks.auditCreate },
}));

import { createApp } from "../src/app.js";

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

describe("Phase 4 verification suite", () => {
  let server: http.Server;
  let baseUrl: string;

  const userId = new mongoose.Types.ObjectId().toString();
  const productId = new mongoose.Types.ObjectId().toString();
  const orderId = new mongoose.Types.ObjectId().toString();
  const catRootId = new mongoose.Types.ObjectId().toString();
  const catChildId = new mongoose.Types.ObjectId().toString();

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
  });

  function mockRole(role: string) {
    if (role === "customer") {
      mocks.verifyToken.mockResolvedValue({ sub: "clerk_customer" });
      mocks.adminFindOne.mockReturnValue(populateLeanChain(null));
      mocks.userFindOne.mockReturnValue(
        leanChain({ _id: new mongoose.Types.ObjectId(userId), clerkUserId: "clerk_customer", status: "active" }),
      );
      return;
    }
    mocks.verifyToken.mockResolvedValue({ sub: `clerk_${role}` });
    mocks.adminFindOne.mockReturnValue(
      populateLeanChain({
        _id: new mongoose.Types.ObjectId(userId),
        clerkUserId: `clerk_${role}`,
        status: "active",
        roleIds: [{ name: role, permissions: [] }],
      }),
    );
    mocks.userFindOne.mockReturnValue(leanChain(null));
  }

  async function reqJson(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (!headers.has("authorization")) headers.set("authorization", "Bearer valid-jwt");
    if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
    const body = (await res.json()) as Record<string, any>;
    return { status: res.status, body };
  }

  it("TC-017/018: enforces RBAC isolation across customer, developer, content_manager, and inventory_manager", async () => {
    for (const role of ["customer", "developer", "content_manager"]) {
      mockRole(role);

      const adjRes = await reqJson("/api/v1/admin/inventory/adjustments", {
        method: "POST",
        headers: { "Idempotency-Key": `idem-rbac-${role}-001` },
        body: JSON.stringify({
          productId,
          variantSku: "KURTA-M",
          operation: "adjustment",
          quantityDelta: 5,
          reason: "Test",
          referenceId: "REF-1",
        }),
      });
      expect(adjRes.status).toBe(403);

      const statusRes = await reqJson(`/api/v1/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ orderStatus: "CONFIRMED" }),
      });
      expect(statusRes.status).toBe(403);

      const analyticsRes = await reqJson("/api/v1/admin/analytics/overview");
      expect(analyticsRes.status).toBe(403);
    }

    // inventory_manager can adjust stock but gets 403 on refunds & CMS
    mockRole("inventory_manager");
    mocks.ledgerFindOne.mockReturnValue(leanChain(null));
    mocks.productFindById.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(productId),
        variants: [{ sku: "KURTA-M", stock: 10, reservedQuantity: 2 }],
      }),
    );
    mocks.productUpdateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    mocks.ledgerCreate.mockResolvedValue([{ _id: new mongoose.Types.ObjectId(), quantityDelta: 5 }]);

    const invOk = await reqJson("/api/v1/admin/inventory/adjustments", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-inv-mgr-001" },
      body: JSON.stringify({
        productId,
        variantSku: "KURTA-M",
        operation: "receipt",
        quantityDelta: 5,
        reason: "Restock",
        referenceId: "PO-101",
      }),
    });
    expect(invOk.status).toBe(201);

    const refundDenied = await reqJson("/api/v1/refunds", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-inv-rfnd-001" },
      body: JSON.stringify({ paymentId: orderId, amountMinor: 1000, reason: "Denied" }),
    });
    expect(refundDenied.status).toBe(403);

    const cmsDenied = await reqJson("/api/v1/admin/pages", {
      method: "POST",
      body: JSON.stringify({ title: "About", slug: "about" }),
    });
    expect(cmsDenied.status).toBe(403);
  });

  it("rejects inventory adjustment dropping stock below reservedQuantity (409) and circular category parentId (422)", async () => {
    mockRole("inventory_manager");
    mocks.ledgerFindOne.mockReturnValue(leanChain(null));
    mocks.productFindById.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(productId),
        variants: [{ sku: "KURTA-M", stock: 5, reservedQuantity: 4 }],
      }),
    );

    const invariantRes = await reqJson("/api/v1/admin/inventory/adjustments", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-inv-fail-001" },
      body: JSON.stringify({
        productId,
        variantSku: "KURTA-M",
        operation: "damage",
        quantityDelta: -2,
        reason: "Damaged batch",
        referenceId: "DMG-1",
      }),
    });
    expect(invariantRes.status).toBe(409);
    expect(invariantRes.body.error.code).toBe("INVARIANT_VIOLATION");

    // Category hierarchy cycles
    mockRole("product_manager");
    mocks.categoryFindById.mockImplementation((id: string) => {
      if (id === catRootId) return leanChain({ _id: catRootId, parentId: null });
      if (id === catChildId) return leanChain({ _id: catChildId, parentId: new mongoose.Types.ObjectId(catRootId) });
      return leanChain(null);
    });

    const selfCycleRes = await reqJson(`/api/v1/admin/categories/${catRootId}`, {
      method: "PATCH",
      body: JSON.stringify({ parentId: catRootId }),
    });
    expect(selfCycleRes.status).toBe(422);
    expect(selfCycleRes.body.error.code).toBe("INVALID_HIERARCHY");

    const descCycleRes = await reqJson(`/api/v1/admin/categories/${catRootId}`, {
      method: "PATCH",
      body: JSON.stringify({ parentId: catChildId }),
    });
    expect(descCycleRes.status).toBe(422);
    expect(descCycleRes.body.error.code).toBe("INVALID_HIERARCHY");
  });

  it("TC-021: rejects unapproved upload folders and resourceType: 'raw'", async () => {
    mockRole("product_manager");

    const badFolderRes = await reqJson("/api/v1/uploads/signature", {
      method: "POST",
      body: JSON.stringify({ folder: "evil/unapproved", resourceType: "image" }),
    });
    expect(badFolderRes.status).toBe(400);

    const rawRes = await reqJson("/api/v1/uploads/signature", {
      method: "POST",
      body: JSON.stringify({ folder: "mayra-ethnic/products", resourceType: "raw" }),
    });
    expect(rawRes.status).toBe(400);
  });

  it("computes verified revenue from captured payments minus processed refunds", async () => {
    mockRole("super_admin");
    const now = new Date();

    mocks.orderFind
      .mockReturnValueOnce(
        leanChain([
          { orderStatus: "CONFIRMED", paymentStatus: "captured", total: 2000, totalMinor: 200000, createdAt: now },
          { orderStatus: "PENDING_PAYMENT", paymentStatus: "pending", total: 5000, totalMinor: 500000, createdAt: now },
          { orderStatus: "CANCELLED", paymentStatus: "failed", total: 3000, totalMinor: 300000, createdAt: now },
        ]),
      )
      .mockReturnValueOnce(leanChain([]));
    mocks.paymentFind.mockReturnValue(
      leanChain([{ amountMinor: 200000, createdAt: now }]),
    );
    mocks.refundFind.mockReturnValue(
      leanChain([{ amountMinor: 50000, createdAt: now }]),
    );
    mocks.productFind.mockReturnValue(
      leanChain([
        {
          _id: new mongoose.Types.ObjectId(productId),
          name: "Silk Kurta",
          sku: "SK-1",
          lowStockThreshold: 5,
          variants: [{ sku: "SK-1-M", stock: 3, reservedQuantity: 0 }],
        },
      ]),
    );

    const res = await reqJson("/api/v1/admin/analytics/overview?preset=7d");
    expect(res.status).toBe(200);
    expect(res.body.data.totalOrders).toBe(3);
    expect(res.body.data.verifiedRevenueMinor).toBe(150000);
    expect(res.body.data.verifiedRevenue).toBe(1500);
    expect(res.body.data.refundTotalMinor).toBe(50000);
    expect(res.body.data.statusCounts).toEqual({ pending: 1, paid: 1, cancelled: 1 });
    expect(res.body.data.lowStockSkuCount).toBe(1);
  });
});
