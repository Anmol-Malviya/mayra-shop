import { describe, expect, it } from "vitest";
import { hasPermission } from "../src/middleware/rbac.js";
import { canTransitionOrder, canTransitionPayment, canTransitionReturn } from "../src/utils/stateMachines.js";

describe("RBAC permission matrix", () => {
  it("denies admin permissions to guests and customers", () => {
    expect(hasPermission("guest", "products.create")).toBe(false);
    expect(hasPermission("customer", "orders.update")).toBe(false);
    expect(hasPermission("customer", "payments.refund")).toBe(false);
  });

  it("grants scoped permissions to managers", () => {
    expect(hasPermission("product_manager", "products.update")).toBe(true);
    expect(hasPermission("product_manager", "payments.refund")).toBe(false);
    expect(hasPermission("order_manager", "orders.update")).toBe(true);
    expect(hasPermission("super_admin", "payments.refund")).toBe(true);
  });
});

describe("State machines", () => {
  it("validates order transitions", () => {
    expect(canTransitionOrder("pending", "confirmed")).toBe(true);
    expect(canTransitionOrder("pending", "delivered")).toBe(false);
    expect(canTransitionOrder("delivered", "return_requested")).toBe(true);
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
