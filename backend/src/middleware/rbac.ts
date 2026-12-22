import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError.js";
import { recordSecurityEvent } from "../modules/security/security.service.js";

export type BusinessRole =
  | "guest"
  | "customer"
  | "support_manager"
  | "order_manager"
  | "product_manager"
  | "inventory_manager"
  | "finance_manager"
  | "content_manager"
  | "store_manager"
  | "super_admin";

export type TechnicalRole =
  | "developer"
  | "senior_dev"
  | "security_auditor"
  | "security_admin"
  | "operations_engineer";

export type UserRole = BusinessRole | TechnicalRole;

export const BUSINESS_ROLES: readonly BusinessRole[] = [
  "guest",
  "customer",
  "support_manager",
  "order_manager",
  "product_manager",
  "inventory_manager",
  "finance_manager",
  "content_manager",
  "store_manager",
  "super_admin",
];

export const TECHNICAL_ROLES: readonly TechnicalRole[] = [
  "developer",
  "senior_dev",
  "security_auditor",
  "security_admin",
  "operations_engineer",
];

export const VALID_ROLES: readonly UserRole[] = [
  ...BUSINESS_ROLES,
  ...TECHNICAL_ROLES,
];

export type BusinessPermission =
  | "business.products.read"
  | "business.products.create"
  | "business.products.update"
  | "business.products.delete"
  | "business.products.publish"
  | "business.inventory.read"
  | "business.inventory.update"
  | "business.orders.read"
  | "business.orders.update"
  | "business.orders.cancel"
  | "business.payments.read"
  | "business.payments.refund"
  | "business.finance.read"
  | "business.finance.export"
  | "business.customers.read"
  | "business.customers.update"
  | "business.coupons.manage"
  | "business.shipping.manage"
  | "business.returns.manage"
  | "business.analytics.read"
  | "business.staff.read"
  | "business.staff.manage"
  | "business.settings.manage"
  | "business.seo.read"
  | "business.seo.manage"
  | "business.content.read"
  | "business.content.manage";

export type EngineeringPermission =
  | "eng.docs.read"
  | "eng.logs.read"
  | "eng.metrics.read"
  | "eng.feature_flags.read"
  | "eng.feature_flags.manage"
  | "eng.webhooks.read"
  | "eng.webhooks.replay"
  | "eng.staging.deploy"
  | "eng.releases.manage"
  | "eng.config.read";

export type SecurityPermission =
  | "security.audit.read"
  | "security.alerts.read"
  | "security.alerts.manage"
  | "security.policies.read"
  | "security.policies.manage"
  | "security.access.read"
  | "security.access.manage"
  | "security.secrets.read"
  | "security.secrets.manage"
  | "security.sessions.revoke"
  | "security.incidents.read"
  | "security.incidents.manage";

export type OperationsPermission =
  | "ops.health.read"
  | "ops.metrics.read"
  | "ops.logs.read"
  | "ops.alerts.read"
  | "ops.alerts.manage"
  | "ops.deployments.read"
  | "ops.deployments.manage"
  | "ops.infrastructure.read"
  | "ops.infrastructure.manage"
  | "ops.backups.read"
  | "ops.backups.manage"
  | "ops.incidents.read"
  | "ops.incidents.manage";

export type Permission =
  | BusinessPermission
  | EngineeringPermission
  | SecurityPermission
  | OperationsPermission;

const ALL_BUSINESS_PERMISSIONS: BusinessPermission[] = [
  "business.products.read",
  "business.products.create",
  "business.products.update",
  "business.products.delete",
  "business.products.publish",
  "business.inventory.read",
  "business.inventory.update",
  "business.orders.read",
  "business.orders.update",
  "business.orders.cancel",
  "business.payments.read",
  "business.payments.refund",
  "business.finance.read",
  "business.finance.export",
  "business.customers.read",
  "business.customers.update",
  "business.coupons.manage",
  "business.shipping.manage",
  "business.returns.manage",
  "business.analytics.read",
  "business.staff.read",
  "business.staff.manage",
  "business.settings.manage",
  "business.seo.read",
  "business.seo.manage",
  "business.content.read",
  "business.content.manage",
];

const ALL_SECURITY_PERMISSIONS: SecurityPermission[] = [
  "security.audit.read",
  "security.alerts.read",
  "security.alerts.manage",
  "security.policies.read",
  "security.policies.manage",
  "security.access.read",
  "security.access.manage",
  "security.secrets.read",
  "security.secrets.manage",
  "security.sessions.revoke",
  "security.incidents.read",
  "security.incidents.manage",
];

const ALL_OPERATIONS_PERMISSIONS: OperationsPermission[] = [
  "ops.health.read",
  "ops.metrics.read",
  "ops.logs.read",
  "ops.alerts.read",
  "ops.alerts.manage",
  "ops.deployments.read",
  "ops.deployments.manage",
  "ops.infrastructure.read",
  "ops.infrastructure.manage",
  "ops.backups.read",
  "ops.backups.manage",
  "ops.incidents.read",
  "ops.incidents.manage",
];

const DEVELOPER_BASE_PERMISSIONS: Permission[] = [
  "eng.docs.read",
  "eng.logs.read",
  "eng.metrics.read",
  "eng.feature_flags.read",
  "eng.webhooks.read",
  "eng.config.read",
  "ops.health.read",
  "ops.metrics.read",
  "ops.deployments.read",
];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  // Business roles
  guest: [],
  customer: [],
  support_manager: [
    "business.customers.read",
    "business.orders.read",
    "business.returns.manage",
  ],
  order_manager: [
    "business.orders.read",
    "business.orders.update",
    "business.orders.cancel",
    "business.shipping.manage",
    "business.returns.manage",
    "business.inventory.read",
  ],
  product_manager: [
    "business.products.read",
    "business.products.create",
    "business.products.update",
    "business.products.publish",
    "business.inventory.read",
    "business.inventory.update",
    "business.seo.read",
    "business.seo.manage",
    "business.content.read",
    "business.content.manage",
  ],
  inventory_manager: [
    "business.products.read",
    "business.inventory.read",
    "business.inventory.update",
    "business.orders.read",
    "business.shipping.manage",
  ],
  finance_manager: [
    "business.orders.read",
    "business.payments.read",
    "business.payments.refund",
    "business.finance.read",
    "business.finance.export",
    "business.analytics.read",
  ],
  content_manager: [
    "business.products.read",
    "business.content.read",
    "business.content.manage",
    "business.seo.read",
    "business.seo.manage",
  ],
  store_manager: [
    "business.products.read",
    "business.products.create",
    "business.products.update",
    "business.products.publish",
    "business.inventory.read",
    "business.inventory.update",
    "business.orders.read",
    "business.orders.update",
    "business.orders.cancel",
    "business.customers.read",
    "business.customers.update",
    "business.coupons.manage",
    "business.shipping.manage",
    "business.returns.manage",
    "business.analytics.read",
    "business.seo.read",
    "business.seo.manage",
    "business.content.read",
    "business.content.manage",
  ],
  super_admin: [
    ...ALL_BUSINESS_PERMISSIONS,
    "security.audit.read",
    "ops.health.read",
  ],

  // Technical roles (strictly separated from business data & finance by default)
  developer: [...DEVELOPER_BASE_PERMISSIONS],
  senior_dev: [
    ...DEVELOPER_BASE_PERMISSIONS,
    "eng.feature_flags.manage",
    "eng.webhooks.replay",
    "eng.staging.deploy",
    "eng.releases.manage",
    "ops.logs.read",
    "ops.alerts.read",
  ],
  security_auditor: [
    "security.audit.read",
    "security.alerts.read",
    "security.policies.read",
    "security.access.read",
    "security.incidents.read",
    "business.staff.read",
    "eng.docs.read",
    "eng.logs.read",
    "eng.config.read",
    "ops.health.read",
    "ops.logs.read",
    "ops.deployments.read",
  ],
  security_admin: [
    ...ALL_SECURITY_PERMISSIONS,
    "business.staff.read",
    "eng.config.read",
    "ops.health.read",
    "ops.logs.read",
    "ops.alerts.read",
  ],
  operations_engineer: [
    ...ALL_OPERATIONS_PERMISSIONS,
    "eng.logs.read",
    "eng.metrics.read",
    "eng.config.read",
    "eng.webhooks.read",
    "security.alerts.read",
    "security.incidents.read",
  ],
};

const TECHNICAL_ROLE_SET = new Set<string>(TECHNICAL_ROLES);
const BUSINESS_ROLE_SET = new Set<string>(BUSINESS_ROLES);

function isPermissionAllowedForRole(role: UserRole, permission: Permission): boolean {
  if (role === "guest" || role === "customer") return false;
  if (BUSINESS_ROLE_SET.has(role)) {
    if (role === "super_admin") {
      return permission.startsWith("business.") || permission === "security.audit.read" || permission === "ops.health.read";
    }
    return permission.startsWith("business.");
  }
  if (TECHNICAL_ROLE_SET.has(role)) {
    if (permission.startsWith("business.") && permission !== "business.staff.read") {
      return false;
    }
    return true;
  }
  return false;
}

export function hasPermission(role: UserRole, permission: Permission, explicit: Permission[] = []): boolean {
  if (!VALID_ROLES.includes(role)) return false;
  if (ROLE_PERMISSIONS[role]?.includes(permission)) return true;
  if (explicit.includes(permission) && isPermissionAllowedForRole(role, permission)) {
    return true;
  }
  return false;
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
      recordSecurityEvent({
        category: "permission_denied",
        severity: "MEDIUM",
        actorId: authUser.userId,
        requestId: res.locals.requestId as string | undefined,
        resource: req.originalUrl,
        metadata: { role: authUser.role, requiredPermission: permission },
      });
      next(new ApiError(403, "FORBIDDEN", "You do not have permission to perform this action."));
      return;
    }

    next();
  };
}
