import http from "node:http";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const {
  verifyTokenMock,
  adminFindOneMock,
  userFindOneMock,
  userFindByIdMock,
  userFindByIdAndUpdateMock,
  productFindByIdMock,
  productFindByIdAndUpdateMock,
  auditCreateMock,
} = vi.hoisted(() => ({
  verifyTokenMock: vi.fn(),
  adminFindOneMock: vi.fn(),
  userFindOneMock: vi.fn(),
  userFindByIdMock: vi.fn(),
  userFindByIdAndUpdateMock: vi.fn(),
  productFindByIdMock: vi.fn(),
  productFindByIdAndUpdateMock: vi.fn(),
  auditCreateMock: vi.fn(),
}));

vi.mock("@clerk/backend", () => ({
  verifyToken: verifyTokenMock,
}));

vi.mock("../src/config/env.js", async () => {
  const actual = await vi.importActual<typeof import("../src/config/env.js")>("../src/config/env.js");
  return {
    ...actual,
    env: {
      ...actual.env,
      CLERK_SECRET_KEY: "sk_test_mock_secret",
      COD_ENABLED: false,
    },
  };
});

vi.mock("../src/modules/users/adminUser.model.js", () => ({
  AdminUserModel: {
    findOne: adminFindOneMock,
  },
}));

vi.mock("../src/modules/users/user.model.js", () => ({
  UserModel: {
    findOne: userFindOneMock,
    findById: userFindByIdMock,
    findByIdAndUpdate: userFindByIdAndUpdateMock,
  },
}));

vi.mock("../src/modules/products/product.model.js", () => ({
  ProductModel: {
    findById: productFindByIdMock,
    findByIdAndUpdate: productFindByIdAndUpdateMock,
  },
}));

vi.mock("../src/modules/audit/auditLog.model.js", () => ({
  AuditLogModel: {
    create: auditCreateMock,
  },
}));

import { createApp } from "../src/app.js";
import { hasPermission } from "../src/middleware/rbac.js";

function leanResult<T>(value: T) {
  return {
    lean: vi.fn().mockResolvedValue(value),
  };
}

function populateLeanResult<T>(value: T) {
  return {
    populate: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(value),
    }),
  };
}

function selectLeanResult<T>(value: T) {
  return {
    select: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(value),
    }),
  };
}

describe("Phase 1 verification suite", () => {
  let server: http.Server;
  let baseUrl: string;

  const validUserId = new mongoose.Types.ObjectId().toString();
  const validProductId = new mongoose.Types.ObjectId().toString();
  const validAdminId = new mongoose.Types.ObjectId().toString();

  beforeAll(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const addr = server.address();
    if (!addr || typeof addr === "string") {
      throw new Error("Failed to bind test server");
    }
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  beforeEach(() => {
    vi.clearAllMocks();
    auditCreateMock.mockImplementation(async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      ...doc,
    }));
  });

  async function request(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (!headers.has("authorization")) {
      headers.set("authorization", "Bearer valid-test-jwt");
    }
    if (init.body && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
    const body = (await res.json()) as Record<string, any>;
    return { status: res.status, body };
  }

  it("TC-DEV: denies finance, secret, and admin-user mutation routes to developer", async () => {
    expect(hasPermission("developer", "business.finance.read")).toBe(false);
    expect(hasPermission("developer", "business.finance.export")).toBe(false);
    expect(hasPermission("developer", "business.payments.read")).toBe(false);
    expect(hasPermission("developer", "business.payments.refund")).toBe(false);
    expect(hasPermission("developer", "security.secrets.read")).toBe(false);
    expect(hasPermission("developer", "security.secrets.manage")).toBe(false);
    expect(hasPermission("developer", "business.customers.update")).toBe(false);
    expect(hasPermission("developer", "business.staff.manage")).toBe(false);

    verifyTokenMock.mockResolvedValue({ sub: "clerk_dev_1" });
    adminFindOneMock.mockReturnValue(
      populateLeanResult({
        _id: validAdminId,
        clerkUserId: "clerk_dev_1",
        status: "active",
        roleIds: [{ name: "developer", permissions: [] }],
      }),
    );
    userFindOneMock.mockReturnValue(leanResult(null));

    const userStatusRes = await request(`/api/v1/admin/users/${validUserId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "suspended" }),
    });
    expect(userStatusRes.status).toBe(403);
    expect(userStatusRes.body.error.code).toBe("FORBIDDEN");

    const productPatchRes = await request(`/api/v1/admin/products/${validProductId}`, {
      method: "PATCH",
      body: JSON.stringify({ name: "Unauthorized Edit" }),
    });
    expect(productPatchRes.status).toBe(403);
    expect(productPatchRes.body.error.code).toBe("FORBIDDEN");

    const productDeleteRes = await request(`/api/v1/admin/products/${validProductId}`, {
      method: "DELETE",
    });
    expect(productDeleteRes.status).toBe(403);
    expect(productDeleteRes.body.error.code).toBe("FORBIDDEN");
  });

  it("blocks suspended and deactivated users even with a valid Clerk JWT", async () => {
    verifyTokenMock.mockResolvedValue({ sub: "clerk_suspended_1" });
    adminFindOneMock.mockReturnValue(populateLeanResult(null));

    userFindOneMock.mockReturnValue(
      leanResult({
        _id: validUserId,
        clerkUserId: "clerk_suspended_1",
        email: "suspended@example.com",
        status: "suspended",
      }),
    );
    const suspendedRes = await request("/api/v1/users/me");
    expect(suspendedRes.status).toBe(403);
    expect(suspendedRes.body.error.code).toBe("ACCOUNT_INACTIVE");

    userFindOneMock.mockReturnValue(
      leanResult({
        _id: validUserId,
        clerkUserId: "clerk_suspended_1",
        email: "deactivated@example.com",
        status: "deactivated",
      }),
    );
    const deactivatedRes = await request("/api/v1/users/me");
    expect(deactivatedRes.status).toBe(403);
    expect(deactivatedRes.body.error.code).toBe("ACCOUNT_INACTIVE");

    adminFindOneMock.mockReturnValue(
      populateLeanResult({
        _id: validAdminId,
        clerkUserId: "clerk_suspended_1",
        status: "suspended",
        roleIds: [{ name: "super_admin", permissions: [] }],
      }),
    );
    const suspendedAdminRes = await request(`/api/v1/admin/users/${validUserId}`);
    expect(suspendedAdminRes.status).toBe(403);
    expect(suspendedAdminRes.body.error.code).toBe("ACCOUNT_INACTIVE");
  });

  it("TC-SEC: writes auditLogs on admin status and product changes, with no audit delete route", async () => {
    verifyTokenMock.mockResolvedValue({ sub: "clerk_admin_1" });
    adminFindOneMock.mockReturnValue(
      populateLeanResult({
        _id: validAdminId,
        clerkUserId: "clerk_admin_1",
        status: "active",
        roleIds: [{ name: "super_admin", permissions: [] }],
      }),
    );
    userFindOneMock.mockReturnValue(leanResult(null));

    // Admin user status update
    userFindByIdMock.mockReturnValue(leanResult({ _id: validUserId, status: "active" }));
    userFindByIdAndUpdateMock.mockReturnValue(leanResult({ _id: validUserId, status: "suspended" }));

    const statusRes = await request(`/api/v1/admin/users/${validUserId}/status`, {
      method: "PATCH",
      headers: { "x-request-id": "req-audit-user-1" },
      body: JSON.stringify({ status: "suspended", reason: "Policy review" }),
    });
    expect(statusRes.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: validAdminId,
        role: "super_admin",
        action: "user.status.updated",
        resource: `user:${validUserId}`,
        requestId: "req-audit-user-1",
        reason: "Policy review",
        changes: { before: { status: "active" }, after: { status: "suspended" } },
      }),
    );

    // Admin product publish
    productFindByIdMock.mockReturnValue(selectLeanResult({ _id: validProductId, status: "draft" }));
    productFindByIdAndUpdateMock.mockReturnValue(
      leanResult({ _id: validProductId, status: "published" }),
    );
    const publishRes = await request(`/api/v1/admin/products/${validProductId}/status`, {
      method: "PATCH",
      headers: { "x-request-id": "req-audit-prod-1" },
      body: JSON.stringify({ status: "published" }),
    });
    expect(publishRes.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "product.published",
        resource: `product:${validProductId}`,
        requestId: "req-audit-prod-1",
      }),
    );

    // Admin product archive
    productFindByIdMock.mockReturnValue(selectLeanResult({ _id: validProductId, status: "published" }));
    productFindByIdAndUpdateMock.mockReturnValue(
      leanResult({ _id: validProductId, status: "archived" }),
    );
    const archiveRes = await request(`/api/v1/admin/products/${validProductId}`, {
      method: "DELETE",
      headers: { "x-request-id": "req-audit-prod-2" },
    });
    expect(archiveRes.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "product.archived",
        resource: `product:${validProductId}`,
        requestId: "req-audit-prod-2",
      }),
    );

    // Verify no audit deletion routes exist
    for (const deletePath of [
      `/api/v1/audit/${validUserId}`,
      `/api/v1/admin/audit/${validUserId}`,
      `/api/v1/audit-logs/${validUserId}`,
    ]) {
      const delRes = await request(deletePath, { method: "DELETE" });
      expect(delRes.status).toBe(404);
      expect(delRes.body.error.code).toBe("NOT_FOUND");
    }
  });

  it("rejects paymentMethod: 'cod' while COD is disabled", async () => {
    verifyTokenMock.mockResolvedValue({ sub: "clerk_customer_1" });
    adminFindOneMock.mockReturnValue(populateLeanResult(null));
    userFindOneMock.mockReturnValue(
      leanResult({
        _id: validUserId,
        clerkUserId: "clerk_customer_1",
        status: "active",
      }),
    );

    const res = await request("/api/v1/orders", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-cod-test-key-001" },
      body: JSON.stringify({
        items: [{ productId: validProductId, variantSku: "KURTA-RED-M", quantity: 1 }],
        shippingAddress: {
          fullName: "Asha Rao",
          phone: "9876543210",
          line1: "12 MG Road",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400001",
          country: "IN",
        },
        paymentMethod: "cod",
      }),
    });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("COD_DISABLED");
  });
});
