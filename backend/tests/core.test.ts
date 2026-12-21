import { describe, expect, it } from "vitest";
import { hasPermission, ROLE_PERMISSIONS } from "../src/middleware/rbac.js";
import { canTransitionOrder, canTransitionPayment, canTransitionReturn } from "../src/utils/stateMachines.js";

describe("RBAC permission matrix", () => {
  it("denies admin permissions to guests and customers", () => {
    expect(hasPermission("guest", "business.products.create")).toBe(false);
    expect(hasPermission("customer", "business.orders.update")).toBe(false);
    expect(hasPermission("customer", "business.payments.refund")).toBe(false);
  });

  it("grants scoped permissions to business managers", () => {
    expect(hasPermission("product_manager", "business.products.update")).toBe(true);
    expect(hasPermission("product_manager", "business.payments.refund")).toBe(false);
    expect(hasPermission("order_manager", "business.orders.update")).toBe(true);
    expect(hasPermission("inventory_manager", "business.inventory.update")).toBe(true);
    expect(hasPermission("inventory_manager", "business.payments.read")).toBe(false);
    expect(hasPermission("finance_manager", "business.finance.export")).toBe(true);
    expect(hasPermission("finance_manager", "business.products.delete")).toBe(false);
    expect(hasPermission("content_manager", "business.content.manage")).toBe(true);
    expect(hasPermission("content_manager", "business.orders.update")).toBe(false);
    expect(hasPermission("super_admin", "business.payments.refund")).toBe(true);
    expect(hasPermission("super_admin", "security.secrets.manage")).toBe(false);
  });

  it("denies finance, secrets, and unrestricted business data to developer", () => {
    expect(hasPermission("developer", "eng.logs.read")).toBe(true);
    expect(hasPermission("developer", "ops.health.read")).toBe(true);
    expect(hasPermission("developer", "business.finance.read")).toBe(false);
    expect(hasPermission("developer", "business.payments.read")).toBe(false);
    expect(hasPermission("developer", "business.customers.read")).toBe(false);
    expect(hasPermission("developer", "security.secrets.read")).toBe(false);
    expect(hasPermission("developer", "security.secrets.manage")).toBe(false);
    expect(hasPermission("developer", "ops.infrastructure.manage")).toBe(false);
  });

  it("grants elevated engineering controls to senior_dev without finance or secrets", () => {
    expect(hasPermission("senior_dev", "eng.staging.deploy")).toBe(true);
    expect(hasPermission("senior_dev", "eng.releases.manage")).toBe(true);
    expect(hasPermission("senior_dev", "business.finance.read")).toBe(false);
    expect(hasPermission("senior_dev", "security.secrets.read")).toBe(false);
  });

  it("keeps security_auditor strictly read-only", () => {
    const auditorPerms = ROLE_PERMISSIONS.security_auditor;
    expect(auditorPerms.length).toBeGreaterThan(0);
    expect(auditorPerms.every((perm) => perm.endsWith(".read"))).toBe(true);
    expect(hasPermission("security_auditor", "security.audit.read")).toBe(true);
    expect(hasPermission("security_auditor", "security.secrets.read")).toBe(false);
    expect(hasPermission("security_auditor", "security.policies.manage")).toBe(false);
    expect(hasPermission("security_auditor", "security.sessions.revoke")).toBe(false);
  });

  it("scopes security_admin and operations_engineer to their namespaces", () => {
    expect(hasPermission("security_admin", "security.policies.manage")).toBe(true);
    expect(hasPermission("security_admin", "security.sessions.revoke")).toBe(true);
    expect(hasPermission("security_admin", "business.payments.refund")).toBe(false);
    expect(hasPermission("operations_engineer", "ops.infrastructure.manage")).toBe(true);
    expect(hasPermission("operations_engineer", "ops.backups.manage")).toBe(true);
    expect(hasPermission("operations_engineer", "business.finance.read")).toBe(false);
    expect(hasPermission("operations_engineer", "security.secrets.manage")).toBe(false);
  });
});

describe("State machines", () => {
  it("validates order transitions", () => {
    expect(canTransitionOrder("PENDING_PAYMENT", "CONFIRMED")).toBe(true);
    expect(canTransitionOrder("PENDING_PAYMENT", "PAYMENT_REVIEW")).toBe(true);
    expect(canTransitionOrder("PENDING_PAYMENT", "DELIVERED")).toBe(false);
    expect(canTransitionOrder("CONFIRMED", "CANCELLATION_REQUESTED")).toBe(true);
    expect(canTransitionOrder("PROCESSING", "READY_TO_SHIP")).toBe(true);
    expect(canTransitionOrder("DELIVERED", "RETURN_REQUESTED")).toBe(true);
    expect(canTransitionOrder("DELIVERED", "COMPLETED")).toBe(true);
    expect(canTransitionOrder("RETURN_REQUESTED", "RETURN_APPROVED")).toBe(true);
    expect(canTransitionOrder("RETURN_APPROVED", "RETURNED")).toBe(true);
    expect(canTransitionOrder("RETURNED", "COMPLETED")).toBe(true);
    expect(canTransitionOrder("PAYMENT_REVIEW", "CONFIRMED")).toBe(true);
  });

  it("validates payment transitions", () => {
    expect(canTransitionPayment("pending", "captured")).toBe(true);
    expect(canTransitionPayment("captured", "refunded")).toBe(true);
    expect(canTransitionPayment("refunded", "captured")).toBe(false);
  });

  it("validates return transitions", () => {
    expect(canTransitionReturn("requested", "approved")).toBe(true);
    expect(canTransitionReturn("rejected", "completed")).toBe(false);
  });
});
