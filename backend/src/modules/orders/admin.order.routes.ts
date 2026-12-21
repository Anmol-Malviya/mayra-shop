import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { canTransitionOrder, type OrderStatus } from "../../utils/stateMachines.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { enqueueNotification } from "../notifications/notification.service.js";
import { PaymentModel } from "../payments/payment.model.js";
import { RefundModel } from "../payments/refund.model.js";
import { InventoryReservationModel } from "../inventory/reservation.model.js";
import { ShipmentModel } from "../shipping/shipment.model.js";
import { OrderModel, type IOrder } from "./order.model.js";

export const adminOrderRouter = Router();

const ORDER_STATUSES: readonly [OrderStatus, ...OrderStatus[]] = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PROCESSING",
  "READY_TO_SHIP",
  "SHIPPED",
  "DELIVERED",
  "CANCELLATION_REQUESTED",
  "CANCELLED",
  "RETURN_REQUESTED",
  "RETURN_APPROVED",
  "RETURNED",
  "COMPLETED",
  "PAYMENT_REVIEW",
];

const SORT_WHITELIST: Record<string, Record<string, 1 | -1>> = {
  createdAt_desc: { createdAt: -1 },
  createdAt_asc: { createdAt: 1 },
  total_desc: { totalMinor: -1, total: -1 },
  total_asc: { totalMinor: 1, total: 1 },
};

const listAdminOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  orderStatus: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z
    .enum(["pending", "authorized", "captured", "failed", "partially_refunded", "refunded", "disputed"])
    .optional(),
  orderNumber: z.string().trim().max(80).optional(),
  userId: z.string().trim().max(120).optional(),
  from: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  to: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  sort: z.enum(["createdAt_desc", "createdAt_asc", "total_desc", "total_asc"]).default("createdAt_desc"),
});

const updateOrderStatusSchema = z.object({
  body: z
    .object({
      orderStatus: z.enum(ORDER_STATUSES),
      reason: z.string().trim().max(500).optional(),
    })
    .strict(),
});

adminOrderRouter.use(requireAuth);

adminOrderRouter.get(
  "/",
  requirePermission("business.orders.read"),
  async (req, res, next) => {
    try {
      const parsed = listAdminOrdersQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        next(parsed.error);
        return;
      }

      const { page, limit, orderStatus, paymentStatus, orderNumber, userId, from, to, sort } =
        parsed.data;
      const filter: Record<string, unknown> = {};
      if (orderStatus) filter.orderStatus = orderStatus;
      if (paymentStatus) filter.paymentStatus = paymentStatus;
      if (orderNumber) filter.orderNumber = orderNumber.toUpperCase();
      if (userId) filter.userId = userId;
      if (from || to) {
        const range: Record<string, Date> = {};
        if (from) range.$gte = new Date(from);
        if (to) range.$lte = new Date(to);
        filter.createdAt = range;
      }

      const skip = (page - 1) * limit;
      const sortSpec = SORT_WHITELIST[sort] ?? SORT_WHITELIST.createdAt_desc;

      const [items, total] = await Promise.all([
        OrderModel.find(filter).sort(sortSpec).skip(skip).limit(limit).lean(),
        OrderModel.countDocuments(filter),
      ]);

      sendSuccess(res, items, 200, {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    } catch (err) {
      next(err);
    }
  },
);

adminOrderRouter.get(
  "/:id",
  requirePermission("business.orders.read"),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_ORDER_ID", "Invalid order ID.");
      }

      const order = await OrderModel.findById(req.params.id).lean<IOrder | null>();
      if (!order) {
        throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
      }

      const [payments, refunds, reservations, shipments] = await Promise.all([
        PaymentModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
        RefundModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
        InventoryReservationModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
        ShipmentModel.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
      ]);

      sendSuccess(res, {
        ...order,
        payments,
        refunds,
        reservations,
        shipments,
      });
    } catch (err) {
      next(err);
    }
  },
);

adminOrderRouter.patch(
  "/:id/status",
  requirePermission("business.orders.update"),
  validate(updateOrderStatusSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_ORDER_ID", "Invalid order ID.");
      }

      const authUser = res.locals.authUser as AuthUser;
      const targetStatus = req.body.orderStatus as OrderStatus;
      const reason = (req.body.reason as string | undefined) ?? `Status updated by ${authUser.role}`;

      let previousStatus: OrderStatus | undefined;
      let updatedOrder: IOrder | null = null;

      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const existing = await OrderModel.findById(req.params.id)
            .session(session)
            .lean<IOrder | null>();
          if (!existing) {
            throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
          }

          if (!canTransitionOrder(existing.orderStatus, targetStatus)) {
            throw new ApiError(
              409,
              "INVALID_TRANSITION",
              `Cannot transition order from '${existing.orderStatus}' to '${targetStatus}'.`,
            );
          }

          previousStatus = existing.orderStatus;
          updatedOrder = await OrderModel.findOneAndUpdate(
            { _id: existing._id, orderStatus: existing.orderStatus },
            {
              $set: { orderStatus: targetStatus },
              $push: {
                statusHistory: {
                  from: existing.orderStatus,
                  to: targetStatus,
                  actorId: authUser.userId,
                  reason,
                  at: new Date(),
                },
              },
            },
            { new: true, session },
          ).lean<IOrder | null>();

          if (!updatedOrder) {
            throw new ApiError(409, "ORDER_STATE_CONFLICT", "Order state changed concurrently.");
          }
        });
      } finally {
        await session.endSession();
      }

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "order.status.updated",
        resource: `order:${req.params.id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          before: { orderStatus: previousStatus },
          after: { orderStatus: targetStatus },
        },
        reason,
      });

      if (updatedOrder && (targetStatus === "SHIPPED" || targetStatus === "DELIVERED")) {
        const order = updatedOrder as IOrder;
        const notifType = targetStatus === "SHIPPED" ? "order_shipped" : "order_delivered";
        await enqueueNotification({
          userId: order.userId ?? "unknown",
          type: notifType,
          template: notifType,
          dedupeKey: `${notifType}:${String(order._id)}`,
          payload: { orderId: String(order._id), orderNumber: order.orderNumber },
        });
      }

      sendSuccess(res, updatedOrder);
    } catch (err) {
      next(err);
    }
  },
);
