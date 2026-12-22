import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "@clerk/backend";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { ROLE_PERMISSIONS, VALID_ROLES, type Permission, type UserRole } from "./rbac.js";
import { recordSecurityEvent } from "../modules/security/security.service.js";
import { AdminUserModel } from "../modules/users/adminUser.model.js";
import { UserModel } from "../modules/users/user.model.js";
import { RoleModel, type IRole } from "../modules/users/role.model.js";

export interface AuthUser {
  userId: string;
  clerkId: string;
  role: UserRole;
  roles: UserRole[];
  permissions: Permission[];
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.header("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      recordSecurityEvent({
        category: "unauthorized_request",
        severity: "LOW",
        requestId: res.locals.requestId as string | undefined,
        resource: req.originalUrl,
        metadata: { reason: "missing_bearer_token" },
      });
      next(new ApiError(401, "UNAUTHORIZED", "Missing bearer authorization token."));
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      recordSecurityEvent({
        category: "unauthorized_request",
        severity: "LOW",
        requestId: res.locals.requestId as string | undefined,
        resource: req.originalUrl,
        metadata: { reason: "empty_bearer_token" },
      });
      next(new ApiError(401, "UNAUTHORIZED", "Empty bearer token."));
      return;
    }

    if (!env.CLERK_SECRET_KEY) {
      next(new ApiError(503, "AUTH_NOT_CONFIGURED", "Clerk authentication is not configured on this server."));
      return;
    }

    const verified = await verifyToken(token, { secretKey: env.CLERK_SECRET_KEY });
    const clerkUserId = verified.sub;

    const [adminUser, user] = await Promise.all([
      AdminUserModel.findOne({ clerkUserId })
        .populate<{ roleIds: IRole[] }>({ path: "roleIds", model: RoleModel })
        .lean(),
      UserModel.findOne({ clerkUserId }).lean(),
    ]);

    if (adminUser) {
      if (adminUser.status !== "active") {
        recordSecurityEvent({
          category: "permission_denied",
          severity: "MEDIUM",
          actorId: clerkUserId,
          requestId: res.locals.requestId as string | undefined,
          resource: req.originalUrl,
          metadata: { reason: "inactive_admin_account", status: adminUser.status },
        });
        next(new ApiError(403, "ACCOUNT_INACTIVE", "Your admin account is suspended or deactivated."));
        return;
      }

      const assignedRoles = (adminUser.roleIds ?? []).filter(
        (r): r is IRole => typeof r === "object" && r !== null && VALID_ROLES.includes(r.name),
      );

      const roleNames = assignedRoles.map((r) => r.name);
      const permissionSet = new Set<Permission>();
      for (const r of assignedRoles) {
        const defaults = ROLE_PERMISSIONS[r.name] ?? [];
        for (const p of defaults) permissionSet.add(p);
        for (const p of r.permissions ?? []) permissionSet.add(p);
      }

      const authUser: AuthUser = {
        userId: String(user?._id ?? adminUser._id),
        clerkId: clerkUserId,
        role: roleNames[0] ?? "guest",
        roles: roleNames,
        permissions: [...permissionSet],
      };
      res.locals.authUser = authUser;
      next();
      return;
    }

    if (user && user.status !== "active") {
      recordSecurityEvent({
        category: "permission_denied",
        severity: "LOW",
        actorId: clerkUserId,
        requestId: res.locals.requestId as string | undefined,
        resource: req.originalUrl,
        metadata: { reason: "inactive_user_account", status: user.status },
      });
      next(new ApiError(403, "ACCOUNT_INACTIVE", "Your account is suspended, deactivated, or deleted."));
      return;
    }

    const authUser: AuthUser = {
      userId: user ? String(user._id) : clerkUserId,
      clerkId: clerkUserId,
      role: "customer",
      roles: ["customer"],
      permissions: [],
    };
    res.locals.authUser = authUser;
    next();
  } catch {
    recordSecurityEvent({
      category: "failed_login",
      severity: "MEDIUM",
      requestId: res.locals.requestId as string | undefined,
      resource: req.originalUrl,
      metadata: { reason: "invalid_or_expired_token" },
    });
    next(new ApiError(401, "INVALID_TOKEN", "Invalid or expired authentication token."));
  }
}
