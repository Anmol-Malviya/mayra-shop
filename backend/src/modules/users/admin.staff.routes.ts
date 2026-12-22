import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import {
  BUSINESS_ROLES,
  ROLE_PERMISSIONS,
  TECHNICAL_ROLES,
  hasPermission,
  requirePermission,
  type UserRole,
} from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { recordSecurityEvent } from "../security/security.service.js";
import { AdminUserModel, type IAdminUser } from "./adminUser.model.js";
import { RoleModel, type IRole } from "./role.model.js";
import { UserModel, type IUser } from "./user.model.js";

export const adminStaffRouter = Router();

const ASSIGNABLE_ROLES = [
  ...BUSINESS_ROLES.filter((r) => r !== "guest" && r !== "customer"),
  ...TECHNICAL_ROLES,
] as [UserRole, ...UserRole[]];

const assignStaffSchema = z.object({
  body: z
    .object({
      userId: z
        .string()
        .refine((v) => mongoose.isValidObjectId(v), "Invalid userId")
        .optional(),
      clerkUserId: z.string().trim().min(2).max(160).optional(),
      email: z.string().trim().email().max(200).optional(),
      roles: z.array(z.enum(ASSIGNABLE_ROLES)).min(1, "Select at least one role."),
      status: z.enum(["active", "suspended", "deactivated"]).default("active"),
      reason: z.string().trim().max(500).optional(),
    })
    .strict()
    .refine(
      (data) => Boolean(data.userId || data.clerkUserId || data.email),
      "Provide a userId, clerkUserId, or email.",
    ),
});

const updateStaffRolesSchema = z.object({
  body: z
    .object({
      roles: z.array(z.enum(ASSIGNABLE_ROLES)).min(1).optional(),
      status: z.enum(["active", "suspended", "deactivated"]).optional(),
      reason: z.string().trim().max(500).optional(),
    })
    .strict()
    .refine(
      (data) => data.roles !== undefined || data.status !== undefined,
      "Provide roles or status to update.",
    ),
});

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasTechnicalRole(roles: string[]): boolean {
  return roles.some((r) => TECHNICAL_ROLES.includes(r as (typeof TECHNICAL_ROLES)[number]));
}

function assertRoleAssignmentAuthorized(
  authUser: AuthUser,
  requestedRoles: UserRole[],
  existingRoles: string[] = [],
): void {
  const touchesSuperAdmin =
    requestedRoles.includes("super_admin") || existingRoles.includes("super_admin");
  if (touchesSuperAdmin && authUser.role !== "super_admin") {
    throw new ApiError(
      403,
      "PRIVILEGED_ROLE_FORBIDDEN",
      "Only a super_admin may assign, modify, or remove the super_admin role.",
    );
  }

  const touchesTechnical =
    hasTechnicalRole(requestedRoles) || hasTechnicalRole(existingRoles);
  if (
    touchesTechnical &&
    authUser.role !== "super_admin" &&
    !hasPermission(authUser.role, "security.access.manage", authUser.permissions)
  ) {
    throw new ApiError(
      403,
      "TECHNICAL_ROLE_FORBIDDEN",
      "Assigning or modifying technical/security roles requires security.access.manage authority.",
    );
  }
}

async function assertNotLastActiveSuperAdmin(targetAdminId: mongoose.Types.ObjectId): Promise<void> {
  const superAdminRole = await RoleModel.findOne({ name: "super_admin" }).select("_id").lean<IRole | null>();
  if (!superAdminRole) return;
  const otherActiveCount = await AdminUserModel.countDocuments({
    _id: { $ne: targetAdminId },
    status: "active",
    roleIds: superAdminRole._id,
  });
  if (otherActiveCount === 0) {
    throw new ApiError(
      409,
      "LAST_SUPER_ADMIN_PROTECTED",
      "Cannot remove, demote, or deactivate the last active super_admin account.",
    );
  }
}

async function ensureRoleIds(roleNames: UserRole[]): Promise<mongoose.Types.ObjectId[]> {
  const uniqueNames = [...new Set(roleNames)];
  const ids: mongoose.Types.ObjectId[] = [];
  for (const name of uniqueNames) {
    const doc = await RoleModel.findOneAndUpdate(
      { name },
      { $setOnInsert: { name, permissions: ROLE_PERMISSIONS[name] ?? [] } },
      { upsert: true, new: true },
    ).lean<IRole>();
    ids.push(doc._id as mongoose.Types.ObjectId);
  }
  return ids;
}

adminStaffRouter.use(requireAuth);

adminStaffRouter.get(
  "/roles",
  requirePermission("business.staff.read"),
  (_req, res) => {
    const roles = ASSIGNABLE_ROLES.map((role) => ({
      name: role,
      namespace: TECHNICAL_ROLES.includes(role as (typeof TECHNICAL_ROLES)[number])
        ? "Technical"
        : "Business",
      permissionCount: (ROLE_PERMISSIONS[role] ?? []).length,
      permissions: ROLE_PERMISSIONS[role] ?? [],
    }));
    sendSuccess(res, roles);
  },
);

adminStaffRouter.get(
  "/candidates",
  requirePermission("business.staff.manage"),
  async (req, res, next) => {
    try {
      const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
      const filter: Record<string, unknown> = { status: { $ne: "deleted" } };
      if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ name: regex }, { email: regex }, { clerkUserId: regex }];
      }

      const [users, existingAdmins] = await Promise.all([
        UserModel.find(filter)
          .select("_id clerkUserId name email status createdAt")
          .sort({ createdAt: -1 })
          .limit(100)
          .lean<IUser[]>(),
        AdminUserModel.find()
          .select("clerkUserId")
          .lean<Array<{ clerkUserId: string }>>(),
      ]);

      const adminClerkIds = new Set(existingAdmins.map((a) => a.clerkUserId));
      sendSuccess(
        res,
        users.map((u) => ({
          _id: String(u._id),
          clerkUserId: u.clerkUserId,
          name: u.name ?? "",
          email: u.email,
          status: u.status,
          isStaff: adminClerkIds.has(u.clerkUserId),
        })),
      );
    } catch (err) {
      next(err);
    }
  },
);

adminStaffRouter.get(
  "/",
  requirePermission("business.staff.read"),
  async (req, res, next) => {
    try {
      const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
      const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
      const filter: Record<string, unknown> = {};
      if (status && ["active", "suspended", "deactivated"].includes(status)) {
        filter.status = status;
      }

      const admins = await AdminUserModel.find(filter)
        .populate<{ roleIds: IRole[] }>("roleIds")
        .sort({ createdAt: -1 })
        .lean();

      const clerkIds = admins.map((a) => a.clerkUserId);
      const users = clerkIds.length
        ? await UserModel.find({ clerkUserId: { $in: clerkIds } })
            .select("clerkUserId name avatar")
            .lean<Array<{ clerkUserId: string; name?: string; avatar?: string }>>()
        : [];
      const userMap = new Map(users.map((u) => [u.clerkUserId, u]));

      let items = admins.map((admin) => {
        const linked = userMap.get(admin.clerkUserId);
        const roleNames = (admin.roleIds ?? [])
          .filter((r): r is IRole => typeof r === "object" && r !== null && typeof r.name === "string")
          .map((r) => r.name);
        return {
          _id: String(admin._id),
          clerkUserId: admin.clerkUserId,
          email: admin.email,
          name: linked?.name ?? "",
          avatar: linked?.avatar ?? "",
          roles: roleNames,
          status: admin.status,
          creator: admin.creator ?? null,
          createdAt: admin.createdAt,
          updatedAt: admin.updatedAt,
        };
      });

      if (search) {
        const s = search.toLowerCase();
        items = items.filter(
          (i) =>
            i.email.toLowerCase().includes(s) ||
            i.name.toLowerCase().includes(s) ||
            i.clerkUserId.toLowerCase().includes(s) ||
            i.roles.some((r) => r.toLowerCase().includes(s)),
        );
      }

      sendSuccess(res, items);
    } catch (err) {
      next(err);
    }
  },
);

adminStaffRouter.post(
  "/assign",
  requirePermission("business.staff.manage"),
  validate(assignStaffSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const { userId, clerkUserId, email, roles, status, reason } = req.body as {
        userId?: string;
        clerkUserId?: string;
        email?: string;
        roles: UserRole[];
        status: "active" | "suspended" | "deactivated";
        reason?: string;
      };

      let targetUser: IUser | null = null;
      if (userId) {
        targetUser = await UserModel.findById(userId).lean<IUser | null>();
      } else if (clerkUserId) {
        targetUser = await UserModel.findOne({ clerkUserId }).lean<IUser | null>();
      } else if (email) {
        targetUser = await UserModel.findOne({ email: email.toLowerCase() }).lean<IUser | null>();
      }

      const resolvedClerkId = targetUser?.clerkUserId ?? clerkUserId;
      const resolvedEmail = (targetUser?.email ?? email)?.toLowerCase();

      if (!resolvedClerkId || !resolvedEmail) {
        throw new ApiError(
          404,
          "USER_NOT_FOUND",
          "Could not resolve user. Select an existing user or provide both clerkUserId and email.",
        );
      }

      const roleIds = await ensureRoleIds(roles);
      const uniqueRoles = [...new Set(roles)];

      const existing = await AdminUserModel.findOne({ clerkUserId: resolvedClerkId })
        .populate<{ roleIds: IRole[] }>("roleIds")
        .lean();

      const beforeRoles = existing
        ? (existing.roleIds ?? [])
            .filter((r): r is IRole => typeof r === "object" && r !== null && typeof r.name === "string")
            .map((r) => r.name)
        : [];

      assertRoleAssignmentAuthorized(authUser, uniqueRoles, beforeRoles);

      if (resolvedClerkId === authUser.clerkId) {
        const addsPrivileged = uniqueRoles.some((r) => !beforeRoles.includes(r));
        if (addsPrivileged && authUser.role !== "super_admin") {
          throw new ApiError(
            403,
            "SELF_ESCALATION_PREVENTED",
            "You cannot grant additional roles to your own account.",
          );
        }
      }

      if (
        existing &&
        beforeRoles.includes("super_admin") &&
        existing.status === "active" &&
        (!uniqueRoles.includes("super_admin") || status !== "active")
      ) {
        await assertNotLastActiveSuperAdmin(existing._id as mongoose.Types.ObjectId);
      }

      const saved = await AdminUserModel.findOneAndUpdate(
        { clerkUserId: resolvedClerkId },
        {
          $set: {
            email: resolvedEmail,
            roleIds,
            status,
          },
          $setOnInsert: {
            clerkUserId: resolvedClerkId,
            creator: authUser.userId,
          },
        },
        { upsert: true, new: true, runValidators: true },
      )
        .populate<{ roleIds: IRole[] }>("roleIds")
        .lean();

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "staff.roles.assigned",
        resource: `adminUser:${saved?._id ?? resolvedClerkId}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          clerkUserId: resolvedClerkId,
          email: resolvedEmail,
          before: { roles: beforeRoles, status: existing?.status ?? null },
          after: { roles: uniqueRoles, status },
        },
        reason,
      });

      recordSecurityEvent({
        category: "role_change",
        severity: "HIGH",
        actorId: authUser.userId,
        requestId: res.locals.requestId as string | undefined,
        resource: `adminUser:${saved?._id ?? resolvedClerkId}`,
        metadata: { targetClerkId: resolvedClerkId, beforeRoles, afterRoles: uniqueRoles, status },
      });

      sendSuccess(
        res,
        {
          _id: String(saved?._id),
          clerkUserId: resolvedClerkId,
          email: resolvedEmail,
          name: targetUser?.name ?? "",
          roles: uniqueRoles,
          status,
          creator: saved?.creator ?? authUser.userId,
          createdAt: saved?.createdAt,
          updatedAt: saved?.updatedAt,
        },
        existing ? 200 : 201,
      );
    } catch (err) {
      next(err);
    }
  },
);

adminStaffRouter.patch(
  "/:id/roles",
  requirePermission("business.staff.manage"),
  validate(updateStaffRolesSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_STAFF_ID", "Invalid staff ID.");
      }

      const authUser = res.locals.authUser as AuthUser;
      const existing = await AdminUserModel.findById(req.params.id)
        .populate<{ roleIds: IRole[] }>("roleIds")
        .lean();

      if (!existing) {
        throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found.");
      }

      const { roles, status, reason } = req.body as {
        roles?: UserRole[];
        status?: "active" | "suspended" | "deactivated";
        reason?: string;
      };

      const isSelf = existing.clerkUserId === authUser.clerkId;
      if (isSelf) {
        if (roles && !roles.includes("super_admin")) {
          throw new ApiError(
            409,
            "SELF_LOCKOUT_PREVENTED",
            "You cannot remove the super_admin role from your own account.",
          );
        }
        if (status && status !== "active") {
          throw new ApiError(
            409,
            "SELF_LOCKOUT_PREVENTED",
            "You cannot suspend or deactivate your own admin account.",
          );
        }
      }

      const beforeRoles = (existing.roleIds ?? [])
        .filter((r): r is IRole => typeof r === "object" && r !== null && typeof r.name === "string")
        .map((r) => r.name);

      if (roles) {
        assertRoleAssignmentAuthorized(authUser, roles, beforeRoles);
      } else {
        assertRoleAssignmentAuthorized(authUser, [], beforeRoles);
      }

      if (
        beforeRoles.includes("super_admin") &&
        existing.status === "active" &&
        ((roles && !roles.includes("super_admin")) || (status && status !== "active"))
      ) {
        await assertNotLastActiveSuperAdmin(existing._id as mongoose.Types.ObjectId);
      }

      const setFields: Record<string, unknown> = {};
      let nextRoles = beforeRoles;
      if (roles) {
        nextRoles = [...new Set(roles)];
        setFields.roleIds = await ensureRoleIds(nextRoles);
      }
      if (status) {
        setFields.status = status;
      }

      const updated = await AdminUserModel.findByIdAndUpdate(
        existing._id,
        { $set: setFields },
        { new: true, runValidators: true },
      ).lean<IAdminUser | null>();

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "staff.roles.updated",
        resource: `adminUser:${existing._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          before: { roles: beforeRoles, status: existing.status },
          after: { roles: nextRoles, status: status ?? existing.status },
        },
        reason,
      });

      recordSecurityEvent({
        category: "role_change",
        severity: "HIGH",
        actorId: authUser.userId,
        requestId: res.locals.requestId as string | undefined,
        resource: `adminUser:${existing._id}`,
        metadata: { targetClerkId: existing.clerkUserId, beforeRoles, afterRoles: nextRoles },
      });

      sendSuccess(res, {
        _id: String(updated?._id ?? existing._id),
        clerkUserId: existing.clerkUserId,
        email: existing.email,
        roles: nextRoles,
        status: updated?.status ?? existing.status,
      });
    } catch (err) {
      next(err);
    }
  },
);

adminStaffRouter.delete(
  "/:id",
  requirePermission("business.staff.manage"),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_STAFF_ID", "Invalid staff ID.");
      }

      const authUser = res.locals.authUser as AuthUser;
      const existing = await AdminUserModel.findById(req.params.id)
        .populate<{ roleIds: IRole[] }>("roleIds")
        .lean();
      if (!existing) {
        throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found.");
      }
      if (existing.clerkUserId === authUser.clerkId) {
        throw new ApiError(
          409,
          "SELF_LOCKOUT_PREVENTED",
          "You cannot remove your own admin membership.",
        );
      }

      const beforeRoles = (existing.roleIds ?? [])
        .filter((r): r is IRole => typeof r === "object" && r !== null && typeof r.name === "string")
        .map((r) => r.name);
      assertRoleAssignmentAuthorized(authUser, [], beforeRoles);
      if (beforeRoles.includes("super_admin") && existing.status === "active") {
        await assertNotLastActiveSuperAdmin(existing._id as mongoose.Types.ObjectId);
      }

      await AdminUserModel.deleteOne({ _id: existing._id });

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "staff.removed",
        resource: `adminUser:${existing._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { clerkUserId: existing.clerkUserId, email: existing.email },
      });

      recordSecurityEvent({
        category: "role_change",
        severity: "HIGH",
        actorId: authUser.userId,
        requestId: res.locals.requestId as string | undefined,
        resource: `adminUser:${existing._id}`,
        metadata: { removedClerkId: existing.clerkUserId, email: existing.email },
      });

      sendSuccess(res, { removed: true, id: String(existing._id) });
    } catch (err) {
      next(err);
    }
  },
);
