export type OrderStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_TO_SHIP"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLATION_REQUESTED"
  | "CANCELLED"
  | "RETURN_REQUESTED"
  | "RETURN_APPROVED"
  | "RETURNED"
  | "COMPLETED"
  | "PAYMENT_REVIEW";

export type PaymentStatus =
  | "pending"
  | "authorized"
  | "captured"
  | "failed"
  | "partially_refunded"
  | "refunded"
  | "disputed";

export type ReturnStatus =
  | "requested"
  | "approved"
  | "rejected"
  | "pickup_scheduled"
  | "received"
  | "inspected"
  | "completed";

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ["CONFIRMED", "CANCELLED", "PAYMENT_REVIEW"],
  CONFIRMED: ["PROCESSING", "CANCELLATION_REQUESTED", "PAYMENT_REVIEW"],
  PROCESSING: ["READY_TO_SHIP", "CANCELLATION_REQUESTED"],
  READY_TO_SHIP: ["SHIPPED", "CANCELLATION_REQUESTED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED", "COMPLETED"],
  CANCELLATION_REQUESTED: ["CANCELLED", "CONFIRMED", "PROCESSING"],
  RETURN_REQUESTED: ["RETURN_APPROVED", "DELIVERED"],
  RETURN_APPROVED: ["RETURNED"],
  RETURNED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
  PAYMENT_REVIEW: ["CONFIRMED", "CANCELLED"],
};

export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["authorized", "captured", "failed"],
  authorized: ["captured", "failed"],
  captured: ["partially_refunded", "refunded", "disputed"],
  failed: ["pending"],
  partially_refunded: ["refunded"],
  refunded: [],
  disputed: ["captured", "refunded"],
};

export const RETURN_TRANSITIONS: Record<ReturnStatus, ReturnStatus[]> = {
  requested: ["approved", "rejected"],
  approved: ["pickup_scheduled", "rejected"],
  rejected: [],
  pickup_scheduled: ["received"],
  received: ["inspected"],
  inspected: ["completed", "rejected"],
  completed: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  return PAYMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canTransitionReturn(from: ReturnStatus, to: ReturnStatus): boolean {
  return RETURN_TRANSITIONS[from]?.includes(to) ?? false;
}
