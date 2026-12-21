import http from "node:http";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyToken: vi.fn(),
  adminFindOne: vi.fn(),
  userFindOne: vi.fn(),
  securityEventCreate: vi.fn(),
  securityEventFind: vi.fn(),
  securityEventCountDocuments: vi.fn(),
  vulnFind: vi.fn(),
  vulnFindById: vi.fn(),
  maintFindOne: vi.fn(),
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
      RAZORPAY_WEBHOOK_SECRET: "whsec_test_rzp",
    },
  };
});

vi.mock("../src/modules/users/adminUser.model.js", () => ({
  AdminUserModel: { findOne: mocks.adminFindOne },
}));
vi.mock("../src/modules/users/user.model.js", () => ({
  UserModel: { findOne: mocks.userFindOne },
}));
vi.mock("../src/modules/security/securityEvent.model.js", () => ({
  SecurityEventModel: {
    create: mocks.securityEventCreate,
    find: mocks.securityEventFind,
    countDocuments: mocks.securityEventCountDocuments,
  },
}));
vi.mock("../src/modules/security/vulnerabilityRecord.model.js", () => ({
  VulnerabilityRecordModel: {
    find: mocks.vulnFind,
    findById: mocks.vulnFindById,
  },
}));
vi.mock("../src/modules/audit/auditLog.model.js", () => ({
  AuditLogModel: { create: mocks.auditCreate },
}));
vi.mock("../src/modules/operations/maintenanceWindow.model.js", () => ({
  MaintenanceWindowModel: { findOne: mocks.maintFindOne },
}));

import { createApp } from "../src/app.js";

function leanChain<T>(value: T) {
  const chain: any = {
    lean: vi.fn().mockResolvedValue(value),
    select: vi.fn().mockImplementation(() => chain),
    sort: vi.fn().mockImplementation(() => chain),
    skip: vi.fn().mockImplementation(() => chain),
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

describe("Phase 5 boundary verification suite (TC-DEV, TC-SEC, TC-OPS)", () => {
  let server: http.Server;
  let baseUrl: string;

  const userId = new mongoose.Types.ObjectId().toString();
  const maintId = new mongoose.Types.ObjectId().toString();
  const vulnId = new mongoose.Types.ObjectId().toString();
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
    Object.defineProperty(mongoose.connection, "readyState", {
      value: 1,
      configurable: true,
    });
    mocks.securityEventCreate.mockResolvedValue({});
    mocks.auditCreate.mockResolvedValue({});
    mocks.maintFindOne.mockReturnValue(leanChain(null));
  });

  function mockRole(role: string) {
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

  it("TC-DEV: denies developer access to admin payments, refunds, and maintenance start", async () => {
    mockRole("developer");

    const paymentsRes = await reqJson("/api/v1/admin/payments");
    expect(paymentsRes.status).toBe(403);

    const refundsRes = await reqJson("/api/v1/refunds", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-dev-rfnd-001" },
      body: JSON.stringify({ paymentId, amountMinor: 1000, reason: "Denied" }),
    });
    expect(refundsRes.status).toBe(403);

    const startRes = await reqJson(`/api/v1/operations/maintenance/${maintId}/start`, {
      method: "POST",
    });
    expect(startRes.status).toBe(403);

    const completeRes = await reqJson(`/api/v1/operations/maintenance/${maintId}/complete`, {
      method: "POST",
    });
    expect(completeRes.status).toBe(403);
  });

  it("TC-SEC: keeps security_auditor strictly read-only with no delete routes for audit or security evidence", async () => {
    mockRole("security_auditor");
    mocks.securityEventFind.mockReturnValue(leanChain([]));
    mocks.securityEventCountDocuments.mockResolvedValue(0);
    mocks.vulnFind.mockReturnValue(leanChain([]));

    const eventsRes = await reqJson("/api/v1/security/events");
    expect(eventsRes.status).toBe(200);

    const vulnsRes = await reqJson("/api/v1/security/vulnerabilities");
    expect(vulnsRes.status).toBe(200);

    const createReviewRes = await reqJson("/api/v1/security/access-reviews", {
      method: "POST",
      body: JSON.stringify({
        subjectId: userId,
        rolesReviewed: ["developer"],
        result: "APPROVED",
        justification: "Routine check",
        nextReviewAt: new Date(Date.now() + 86_400_000).toISOString(),
      }),
    });
    expect(createReviewRes.status).toBe(403);

    const patchVulnRes = await reqJson(`/api/v1/security/vulnerabilities/${vulnId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "CLOSED" }),
    });
    expect(patchVulnRes.status).toBe(403);

    // No DELETE routes exist for auditLogs or securityEvents
    const delAudit = await reqJson(`/api/v1/admin/audit-logs/${userId}`, { method: "DELETE" });
    expect(delAudit.status).toBe(404);
    expect(delAudit.body.error.code).toBe("NOT_FOUND");

    const delSecEvent = await reqJson(`/api/v1/security/events/${userId}`, { method: "DELETE" });
    expect(delSecEvent.status).toBe(404);
    expect(delSecEvent.body.error.code).toBe("NOT_FOUND");
  });

  it("TC-SEC: records invalid_webhook_signature security event on bad Razorpay signature", async () => {
    const res = await fetch(`${baseUrl}/api/v1/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": "invalid_signature_hex",
        "x-request-id": "req-bad-wh-1",
      },
      body: JSON.stringify({ event: "payment.captured" }),
    });
    expect(res.status).toBe(400);
    expect(mocks.securityEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "invalid_webhook_signature",
        severity: "HIGH",
        requestId: "req-bad-wh-1",
      }),
    );
  });

  it("rejects vulnerability ACCEPTED_RISK without justification, approvedBy, and reviewDueAt (422)", async () => {
    mockRole("security_admin");
    mocks.vulnFindById.mockReturnValue(
      leanChain({ _id: vulnId, status: "OPEN", riskAcceptance: undefined }),
    );

    const res = await reqJson(`/api/v1/security/vulnerabilities/${vulnId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "ACCEPTED_RISK" }),
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("RISK_ACCEPTANCE_INCOMPLETE");
  });
});
