import { describe, expect, it } from "vitest";
import { hasPermission } from "../src/middleware/rbac.js";
import { RefundModel } from "../src/modules/payments/refund.model.js";
import { WebhookEventModel } from "../src/modules/payments/webhookEvent.model.js";

describe("Phase 3.6 enterprise security & integrity hardening", () => {
  it("prevents explicit permissions from bypassing role-domain isolation", () => {
    expect(hasPermission("customer", "business.payments.refund", ["business.payments.refund"])).toBe(false);
    expect(hasPermission("guest", "security.audit.read", ["security.audit.read"])).toBe(false);
    expect(hasPermission("store_manager", "security.secrets.manage", ["security.secrets.manage"])).toBe(false);
    expect(hasPermission("store_manager", "eng.webhooks.replay", ["eng.webhooks.replay"])).toBe(false);
    expect(hasPermission("developer", "business.payments.refund", ["business.payments.refund"])).toBe(false);
    expect(hasPermission("developer", "business.staff.manage", ["business.staff.manage"])).toBe(false);

    // Same-domain explicit grants still work
    expect(hasPermission("order_manager", "business.analytics.read", ["business.analytics.read"])).toBe(true);
    expect(hasPermission("developer", "eng.webhooks.replay", ["eng.webhooks.replay"])).toBe(true);
  });

  it("supports reconciliation_required state on RefundModel", () => {
    const statusPath = RefundModel.schema.path("status") as { enumValues?: string[] };
    expect(statusPath.enumValues).toContain("reconciliation_required");
    expect(statusPath.enumValues).toContain("processed");
    expect(statusPath.enumValues).toContain("failed");
  });

  it("defines compound unique index { provider, eventId } and extended lifecycle on WebhookEventModel", () => {
    const statusPath = WebhookEventModel.schema.path("status") as { enumValues?: string[] };
    expect(statusPath.enumValues).toContain("received");
    expect(statusPath.enumValues).toContain("retryable");
    expect(statusPath.enumValues).toContain("dead_letter");

    const indexes = WebhookEventModel.schema.indexes();
    const hasCompoundUnique = indexes.some(
      ([fields, opts]) =>
        fields.provider === 1 &&
        fields.eventId === 1 &&
        (opts as { unique?: boolean } | undefined)?.unique === true,
    );
    expect(hasCompoundUnique).toBe(true);
  });
});
