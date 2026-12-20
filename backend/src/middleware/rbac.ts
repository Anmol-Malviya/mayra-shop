import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError.js";

export type UserRole =
  | "guest"
  | "customer"
  | "support_manager"
  | "order_manager"
  | "product_manager"
  | "store_manager"
  | "super_admin";

export type Permission =
  | "products.read"
  | "products.create"
  | "products.update"
  | "products.delete"
  | "products.publish"
  | "inventory.read"
  | "inventory.update"
  | "orders.read"
  | "orders.update"
  | "orders.cancel"
  | "payments.read"
  | "payments.refund"
  | "customers.read"
  | "customers.update"
  | "coupons.manage"
  | "shipping.manage"
  | "returns.manage"
  | "analytics.read"
  | "staff.read"
  | "staff.manage"
  | "settings.manage"
  | "audit.read"
  | "seo.read"
  | "seo.manage"
  | "content.manage";

const ALL_PERMISSIONS: Permission[] = [
  "products.read",
  "products.create",
  "products.update",
  "products.delete",
  "products.publish",
  "inventory.read",
  "inventory.update",
  "orders.read",
  "orders.update",
  "orders.cancel",
  "payments.read",
  "payments.refund",
  "customers.read",
  "customers.update",
  "coupons.manage",
  "shipping.manage",
  "returns.manage",
  "analytics.read",
  "staff.read",
  "staff.manage",
  "settings.manage",
  "audit.read",
  "seo.read",
  "seo.manage",
  "content.manage",
];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  guest: [],
  customer: [],
  support_manager: ["customers.read", "orders.read", "returns.manage"],
  order_manager: ["orders.read", "orders.update", "orders.cancel", "shipping.manage", "returns.manage", "inventory.read"],
  product_manager: [
    "products.read",
    "products.create",
    "products.update",
    "products.publish",
    "inventory.read",
    "inventory.update",
    "seo.read",
    "seo.manage",
    "content.manage",
  ],
  store_manager: [
    "products.read",
    "products.create",
    "products.update",
    "products.publish",
    "inventory.read",
    "inventory.update",
    "orders.read",
    "orders.update",
    "orders.cancel",
    "customers.read",
    "customers.update",
    "coupons.manage",
    "shipping.manage",
    "returns.manage",
    "analytics.read",
    "seo.read",
    "seo.manage",
    "content.manage",
  ],
  super_admin: ALL_PERMISSIONS,
};

export function hasPermission(role: UserRole, permission: Permission, explicit: Permission[] = []): boolean {
  if (explicit.includes(permission)) return true;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authUser = res.locals.authUser as
      | { userId: string; role: UserRole; permissions?: Permission[] }
      | undefined;

    if (!authUser) {
      next(new ApiError(401, "UNAUTHORIZED", "Authentication required."));
      return;
    }

    if (!hasPermission(authUser.role, permission, authUser.permissions)) {
      next(new ApiError(403, "FORBIDDEN", "You do not have permission to perform this action."));
      return;
    }

    next();
  };
}
