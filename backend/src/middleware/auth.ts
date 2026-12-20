import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "@clerk/backend";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import type { Permission, UserRole } from "./rbac.js";

export interface AuthUser {
  userId: string;
  clerkId: string;
  role: UserRole;
  permissions: Permission[];
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.header("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      next(new ApiError(401, "UNAUTHORIZED", "Missing bearer authorization token."));
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      next(new ApiError(401, "UNAUTHORIZED", "Empty bearer token."));
      return;
    }

    if (!env.CLERK_SECRET_KEY) {
      next(new ApiError(503, "AUTH_NOT_CONFIGURED", "Clerk authentication is not configured on this server."));
      return;
    }

    const verified = await verifyToken(token, { secretKey: env.CLERK_SECRET_KEY });
    const roleClaim = (verified.metadata as { role?: UserRole } | undefined)?.role ?? "customer";
    const validRoles: UserRole[] = [
      "guest",
      "customer",
      "support_manager",
      "order_manager",
      "product_manager",
      "store_manager",
      "super_admin",
    ];
    const role: UserRole = validRoles.includes(roleClaim) ? roleClaim : "customer";

    const authUser: AuthUser = {
      userId: verified.sub,
      clerkId: verified.sub,
      role,
      permissions: [],
    };
    res.locals.authUser = authUser;
    next();
  } catch {
    next(new ApiError(401, "INVALID_TOKEN", "Invalid or expired authentication token."));
  }
}
