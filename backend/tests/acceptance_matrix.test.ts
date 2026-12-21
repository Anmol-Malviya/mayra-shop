import http from "node:http";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyToken: vi.fn(),
  adminFindOne: vi.fn(),
  userFindOne: vi.fn(),
  productFindOne: vi.fn(),
  orderFindById: vi.fn(),
  orderCreate: vi.fn(),
  idemFindOne: vi.fn(),
  paymentFindById: vi.fn(),
  maintFindOne: vi.fn(),
  securityEventCreate: vi.fn(),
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
  ProductModel: { findOne: mocks.productFindOne },
}));
vi.mock("../src/modules/orders/order.model.js", () => ({
  OrderModel: { findById: mocks.orderFindById, create: mocks.orderCreate },
}));
vi.mock("../src/modules/orders/idempotency.model.js", async () => {
  const actual = await vi.importActual<typeof import("../src/modules/orders/idempotency.model.js")>(
    "../src/modules/orders/idempotency.model.js",
  );
  return {
    ...actual,
    IdempotencyRecordModel: { findOne: mocks.idemFindOne },
  };
});
vi.mock("../src/modules/payments/payment.model.js", () => ({
  PaymentModel: { findById: mocks.paymentFindById },
}));
vi.mock("../src/modules/operations/maintenanceWindow.model.js", () => ({
  MaintenanceWindowModel: { findOne: mocks.maintFindOne },
}));
vi.mock("../src/modules/security/securityEvent.model.js", () => ({
  SecurityEventModel: { create: mocks.securityEventCreate },
}));
vi.mock("../src/modules/audit/auditLog.model.js", () => ({
  AuditLogModel: { create: mocks.auditCreate },
}));

import { createApp } from "../src/app.js";
import { hashOrderPayload } from "../src/modules/orders/idempotency.model.js";

function leanChain<T>(value: T) {
  const chain: any = {
    lean: vi.fn().mockResolvedValue(value),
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

describe("SRS §18.2 acceptance matrix & security sweep", () => {
  let server: http.Server;
  let baseUrl: string;

  const ownerId = new mongoose.Types.ObjectId().toString();
  const otherUserId = new mongoose.Types.ObjectId().toString();
  const productId = new mongoose.Types.ObjectId().toString();
  const orderId = new mongoose.Types.ObjectId().toString();
  const paymentId = new mongoose.Types.ObjectId().toString();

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
    Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
    mocks.maintFindOne.mockReturnValue(leanChain(null));
    mocks.securityEventCreate.mockResolvedValue({});
    mocks.auditCreate.mockResolvedValue({});
  });

  function mockCustomer(id: string, extraMeta: Record<string, unknown> = {}) {
    mocks.verifyToken.mockResolvedValue({ sub: `clerk_${id}`, metadata: extraMeta });
    mocks.adminFindOne.mockReturnValue(populateLeanChain(null));
    mocks.userFindOne.mockReturnValue(
      leanChain({ _id: new mongoose.Types.ObjectId(id), clerkUserId: `clerk_${id}`, status: "active" }),
    );
  }

  function mockContentManager() {
    mocks.verifyToken.mockResolvedValue({ sub: "clerk_cms" });
    mocks.adminFindOne.mockReturnValue(
      populateLeanChain({
        _id: new mongoose.Types.ObjectId(ownerId),
        clerkUserId: "clerk_cms",
        status: "active",
        roleIds: [{ name: "content_manager", permissions: [] }],
      }),
    );
    mocks.userFindOne.mockReturnValue(leanChain(null));
  }

  async function reqJson(path: string, init: RequestInit = {}, auth = true) {
    const headers = new Headers(init.headers);
    if (auth && !headers.has("authorization")) headers.set("authorization", "Bearer valid-jwt");
    if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
    const text = await res.text();
    let body: Record<string, any> = {};
    try {
      body = JSON.parse(text);
    } catch {
      body = { raw: text };
    }
    return { status: res.status, body };
  }

  it("TC-001/002: shows published products and hides unpublished products", async () => {
    mocks.productFindOne.mockReturnValueOnce(
      leanChain({ _id: productId, slug: "silk-kurta", status: "published" }),
    );
    const pubRes = await reqJson("/api/v1/products/silk-kurta", {}, false);
    expect(pubRes.status).toBe(200);

    mocks.productFindOne.mockReturnValueOnce(leanChain(null));
    const draftRes = await reqJson("/api/v1/products/draft-kurta", {}, false);
    expect(draftRes.status).toBe(404);
  });

  it("TC-003/004: blocks inactive variant and allows valid active variant in checkout quote", async () => {
    mockCustomer(ownerId);
    mocks.productFindOne.mockReturnValue(
      leanChain({
        _id: new mongoose.Types.ObjectId(productId),
        name: "Silk Kurta",
        categorySlug: "kurtas",
        status: "published",
        basePrice: 1500,
        basePriceMinor: 150000,
        taxRate: 12,
        variants: [
          { sku: "INACTIVE-SKU", size: "XL", color: "Blue", stock: 5, reservedQuantity: 0, isActive: false },
          { sku: "ACTIVE-SKU", size: "M", color: "Red", stock: 5, reservedQuantity: 1, isActive: true },
        ],
      }),
    );

    const inactiveRes = await reqJson("/api/v1/checkout/quote", {
      method: "POST",
      body: JSON.stringify({ items: [{ productId, variantSku: "INACTIVE-SKU", quantity: 1 }] }),
    });
    expect(inactiveRes.status).toBe(200);
    expect(inactiveRes.body.data.canCheckout).toBe(false);
    expect(inactiveRes.body.data.errors.length).toBe(1);

    const validRes = await reqJson("/api/v1/checkout/quote", {
      method: "POST",
      body: JSON.stringify({ items: [{ productId, variantSku: "ACTIVE-SKU", quantity: 1 }] }),
    });
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.canCheckout).toBe(true);
  });

  it("TC-005/006/020: rejects negative quantities and blocks cross-user order/payment IDOR", async () => {
    mockCustomer(otherUserId);

    const negQtyRes = await reqJson("/api/v1/orders", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-neg-qty-001" },
      body: JSON.stringify({
        items: [{ productId, variantSku: "ACTIVE-SKU", quantity: -2 }],
        shippingAddress: {
          fullName: "Test User",
          phone: "9876543210",
          line1: "12 MG Road",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400001",
          country: "IN",
        },
      }),
    });
    expect(negQtyRes.status).toBe(400);
    expect(negQtyRes.body.error.code).toBe("VALIDATION_ERROR");

    mocks.orderFindById.mockReturnValue(leanChain({ _id: orderId, userId: ownerId }));
    const idorOrder = await reqJson(`/api/v1/orders/${orderId}`);
    expect(idorOrder.status).toBe(403);

    mocks.paymentFindById.mockReturnValue(leanChain({ _id: paymentId, userId: ownerId }));
    const idorPayment = await reqJson(`/api/v1/payments/${paymentId}`);
    expect(idorPayment.status).toBe(403);
  });

  it("TC-009: replays duplicate checkout idempotently without creating a second order", async () => {
    mockCustomer(ownerId);
    const payload = {
      items: [{ productId, variantSku: "ACTIVE-SKU", quantity: 1 }],
      shippingAddress: {
        fullName: "Asha Rao",
        phone: "9876543210",
        line1: "12 MG Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        country: "IN",
      },
      paymentMethod: "razorpay",
    };
    const requestHash = hashOrderPayload({
      items: payload.items,
      shippingAddress: payload.shippingAddress,
      couponCode: null,
      paymentMethod: "razorpay",
    });

    mocks.idemFindOne.mockReturnValue(leanChain({ requestHash, orderId }));
    mocks.orderFindById.mockReturnValue(leanChain({ _id: orderId, orderNumber: "ME-REPLAY-1" }));

    const replay = await reqJson("/api/v1/orders", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-replay-key-001" },
      body: JSON.stringify(payload),
    });
    expect(replay.status).toBe(200);
    expect(replay.body.meta.idempotentReplay).toBe(true);
    expect(mocks.orderCreate).not.toHaveBeenCalled();
  });

  it("TC-022: blocks publishing CMS page missing required SEO metadata", async () => {
    mockContentManager();
    const res = await reqJson("/api/v1/admin/pages", {
      method: "POST",
      body: JSON.stringify({
        title: "Our Story",
        slug: "our-story",
        content: "Brand story",
        status: "published",
      }),
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("PUBLISH_VALIDATION_FAILED");
  });

  it("TC-025: /health/ready returns 503 when DB is down and 200 when connected", async () => {
    Object.defineProperty(mongoose.connection, "readyState", { value: 0, configurable: true });
    const downRes = await reqJson("/health/ready", {}, false);
    expect(downRes.status).toBe(503);

    Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
    const upRes = await reqJson("/health/ready", {}, false);
    expect(upRes.status).toBe(200);
    expect(upRes.body.data.database).toBe("connected");
  });

  it("security sweep: blocks auth bypass, forged role metadata, mass assignment, invalid IDs, and oversized payloads", async () => {
    // 1. Auth bypass (no token)
    const noAuth = await reqJson("/api/v1/users/me", {}, false);
    expect(noAuth.status).toBe(401);

    // 2. Privilege escalation via forged JWT metadata.role = "super_admin"
    mockCustomer(ownerId, { role: "super_admin" });
    const privesc = await reqJson(`/api/v1/admin/users/${otherUserId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "suspended" }),
    });
    expect(privesc.status).toBe(403);

    // 3. Mass assignment on PATCH /api/v1/users/me
    const massAssign = await reqJson("/api/v1/users/me", {
      method: "PATCH",
      body: JSON.stringify({ name: "Safe", status: "active", role: "super_admin" }),
    });
    expect(massAssign.status).toBe(400);
    expect(massAssign.body.error.code).toBe("VALIDATION_ERROR");

    // 4. NoSQL operator injection / malformed ID
    const badId = await reqJson("/api/v1/orders/$ne");
    expect(badId.status).toBe(400);

    // 5. Oversized payload (> 1mb)
    const hugeBody = JSON.stringify({ padding: "x".repeat(1_200_000) });
    const oversized = await reqJson("/api/v1/orders", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-huge-001" },
      body: hugeBody,
    });
    expect(oversized.status).toBe(413);
  });
});
