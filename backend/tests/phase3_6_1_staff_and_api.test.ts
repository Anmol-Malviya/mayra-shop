import { describe, expect, it, vi, beforeEach } from "vitest";
import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import mongoose from "mongoose";

const mocks = vi.hoisted(() => ({
  authUser: {
    userId: "actor-1",
    clerkId: "clerk_actor",
    email: "actor@mayra.local",
    role: "store_manager",
    permissions: ["business.staff.manage", "business.staff.read"],
  },
  roleFindOne: vi.fn(),
  roleFindOneAndUpdate: vi.fn(),
  adminFindOne: vi.fn(),
  adminFindById: vi.fn(),
  adminFindOneAndUpdate: vi.fn(),
  adminFindByIdAndUpdate: vi.fn(),
  adminDeleteOne: vi.fn(),
  adminCountDocuments: vi.fn(),
  userFindById: vi.fn(),
  userFindOne: vi.fn(),
  logAuditEvent: vi.fn(),
  recordSecurityEvent: vi.fn(),
}));

vi.mock("../src/middleware/auth.js", () => ({
  requireAuth: (_req: express.Request, res: express.Response, next: express.NextFunction) => {
    res.locals.authUser = mocks.authUser;
    next();
  },
}));
vi.mock("../src/modules/audit/audit.service.js", () => ({
  logAuditEvent: mocks.logAuditEvent,
}));
vi.mock("../src/modules/security/security.service.js", () => ({
  recordSecurityEvent: mocks.recordSecurityEvent,
}));
vi.mock("../src/modules/users/role.model.js", () => ({
  RoleModel: {
    findOne: mocks.roleFindOne,
    findOneAndUpdate: mocks.roleFindOneAndUpdate,
  },
}));
vi.mock("../src/modules/users/adminUser.model.js", () => ({
  AdminUserModel: {
    findOne: mocks.adminFindOne,
    findById: mocks.adminFindById,
    findOneAndUpdate: mocks.adminFindOneAndUpdate,
    findByIdAndUpdate: mocks.adminFindByIdAndUpdate,
    deleteOne: mocks.adminDeleteOne,
    countDocuments: mocks.adminCountDocuments,
  },
}));
vi.mock("../src/modules/users/user.model.js", () => ({
  UserModel: {
    findById: mocks.userFindById,
    findOne: mocks.userFindOne,
  },
}));

import { adminStaffRouter } from "../src/modules/users/admin.staff.routes.js";
import { errorHandler } from "../src/middleware/errorHandler.js";

function leanChain<T>(value: T) {
  return {
    populate: () => ({ lean: async () => value }),
    select: () => ({ lean: async () => value }),
    lean: async () => value,
  };
}

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/admin/staff", adminStaffRouter);
  app.use(errorHandler);
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  }
}

describe("Phase 3.6.1 staff role authorization route regression", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authUser = {
      userId: "actor-1",
      clerkId: "clerk_actor",
      email: "actor@mayra.local",
      role: "store_manager",
      permissions: ["business.staff.manage", "business.staff.read"],
    };
    mocks.roleFindOneAndUpdate.mockImplementation((filter: { name: string }) => ({
      lean: async () => ({ _id: new mongoose.Types.ObjectId(), name: filter.name }),
    }));
    mocks.userFindOne.mockReturnValue(leanChain({ clerkUserId: "clerk_target", email: "t@mayra.local", name: "Target" }));
    mocks.adminFindOne.mockReturnValue(leanChain(null));
    mocks.roleFindOne.mockReturnValue(leanChain({ _id: new mongoose.Types.ObjectId(), name: "super_admin" }));
  });

  it("blocks non-super_admin from assigning super_admin role (403 PRIVILEGED_ROLE_FORBIDDEN)", async () => {
    await withServer(async (base) => {
      const res = await fetch(`${base}/api/v1/admin/staff/assign`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clerkUserId: "clerk_target", email: "t@mayra.local", roles: ["super_admin"] }),
      });
      expect(res.status).toBe(403);
      const body = (await res.json()) as { error?: { code?: string } };
      expect(body.error?.code).toBe("PRIVILEGED_ROLE_FORBIDDEN");
      expect(mocks.adminFindOneAndUpdate).not.toHaveBeenCalled();
    });
  });

  it("blocks business staff manager from assigning technical roles (403 TECHNICAL_ROLE_FORBIDDEN)", async () => {
    await withServer(async (base) => {
      const res = await fetch(`${base}/api/v1/admin/staff/assign`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clerkUserId: "clerk_target", email: "t@mayra.local", roles: ["security_admin"] }),
      });
      expect(res.status).toBe(403);
      const body = (await res.json()) as { error?: { code?: string } };
      expect(body.error?.code).toBe("TECHNICAL_ROLE_FORBIDDEN");
      expect(mocks.adminFindOneAndUpdate).not.toHaveBeenCalled();
    });
  });

  it("blocks self-escalation via POST /assign (403 SELF_ESCALATION_PREVENTED)", async () => {
    mocks.userFindOne.mockReturnValue(leanChain({ clerkUserId: "clerk_actor", email: "actor@mayra.local", name: "Actor" }));
    mocks.adminFindOne.mockReturnValue(
      leanChain({ _id: new mongoose.Types.ObjectId(), clerkUserId: "clerk_actor", status: "active", roleIds: [{ name: "store_manager" }] }),
    );
    await withServer(async (base) => {
      const res = await fetch(`${base}/api/v1/admin/staff/assign`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clerkUserId: "clerk_actor", email: "actor@mayra.local", roles: ["store_manager", "finance_manager"] }),
      });
      expect(res.status).toBe(403);
      const body = (await res.json()) as { error?: { code?: string } };
      expect(body.error?.code).toBe("SELF_ESCALATION_PREVENTED");
      expect(mocks.adminFindOneAndUpdate).not.toHaveBeenCalled();
    });
  });

  it("blocks removing the last active super_admin (409 LAST_SUPER_ADMIN_PROTECTED)", async () => {
    const targetId = new mongoose.Types.ObjectId();
    mocks.authUser = {
      userId: "sa-1",
      clerkId: "clerk_sa1",
      email: "sa1@mayra.local",
      role: "super_admin",
      permissions: ["business.staff.manage", "business.staff.read"],
    };
    mocks.adminFindById.mockReturnValue(
      leanChain({ _id: targetId, clerkUserId: "clerk_sa2", email: "sa2@mayra.local", status: "active", roleIds: [{ name: "super_admin" }] }),
    );
    mocks.adminCountDocuments.mockResolvedValue(0);

    await withServer(async (base) => {
      const res = await fetch(`${base}/api/v1/admin/staff/${String(targetId)}`, { method: "DELETE" });
      expect(res.status).toBe(409);
      const body = (await res.json()) as { error?: { code?: string } };
      expect(body.error?.code).toBe("LAST_SUPER_ADMIN_PROTECTED");
      expect(mocks.adminDeleteOne).not.toHaveBeenCalled();
    });
  });
});
