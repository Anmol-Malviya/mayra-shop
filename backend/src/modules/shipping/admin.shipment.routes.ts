import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { canTransitionOrder } from "../../utils/stateMachines.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { enqueueNotification } from "../notifications/notification.service.js";
import { OrderModel, type IOrder } from "../orders/order.model.js";
import { defaultShippingAdapter } from "./manual.adapter.js";
import { ShipmentModel, type IShipment, type ShipmentStatus } from "./shipment.model.js";

export const adminShipmentRouter = Router();

const SHIPMENT_STATUSES: readonly [ShipmentStatus, ...ShipmentStatus[]] = [
  "pending",
  "label_created",
  "dispatched",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "rto",
];

const listShipmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(SHIPMENT_STATUSES).optional(),
  orderId: z.string().optional(),
  trackingNumber: z.string().trim().max(120).optional(),
  from: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  to: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
});

const createShipmentSchema = z.object({
  body: z
    .object({
      orderId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid orderId"),
      carrierName: z.string().trim().max(120).optional(),
      trackingNumber: z.string().trim().max(120).optional(),
      trackingUrl: z.string().trim().url().max(500).optional(),
      orderStatus: z.enum(["READY_TO_SHIP", "SHIPPED"]).default("READY_TO_SHIP"),
    })
    .strict(),
});

const updateShipmentSchema = z.object({
  body: z
    .object({
      carrierName: z.string().trim().max(120).optional(),
      trackingNumber: z.string().trim().max(120).optional(),
      trackingUrl: z.string().trim().url().max(500).optional(),
      status: z.enum(SHIPMENT_STATUSES).optional(),
      location: z.string().trim().max(120).optional(),
      description: z.string().trim().max(300).optional(),
    })
    .strict(),
});

adminShipmentRouter.use(requireAuth);

adminShipmentRouter.get(
  "/",
  requirePermission("business.shipping.manage"),
  async (req, res, next) => {
    try {
      const parsed = listShipmentsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        next(parsed.error);
        return;
      }

      const { page, limit, status, orderId, trackingNumber, from, to } = parsed.data;
      const filter: Record<string, unknown> = {};
      if (status) filter.status = status;
      if (trackingNumber) filter.trackingNumber = trackingNumber;
      if (orderId) {
        if (!mongoose.isValidObjectId(orderId)) {
          throw new ApiError(400, "INVALID_ORDER_ID", "Invalid orderId.");
        }
        filter.orderId = new mongoose.Types.ObjectId(orderId);
      }
      if (from || to) {
        const range: Record<string, Date> = {};
        if (from) range.$gte = new Date(from);
        if (to) range.$lte = new Date(to);
        filter.createdAt = range;
      }

      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        ShipmentModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        ShipmentModel.countDocuments(filter),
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

adminShipmentRouter.post(
  "/",
  requirePermission("business.shipping.manage"),
  validate(createShipmentSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const { orderId, carrierName, trackingNumber, trackingUrl, orderStatus } = req.body as {
        orderId: string;
        carrierName?: string;
        trackingNumber?: string;
        trackingUrl?: string;
        orderStatus: "READY_TO_SHIP" | "SHIPPED";
      };

      const order = await OrderModel.findById(orderId).lean<IOrder | null>();
      if (!order) {
        throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
      }

      const serviceability = await defaultShippingAdapter.checkServiceability(
        order.shippingAddress.pincode,
      );
      if (!serviceability.serviceable) {
        throw new ApiError(
          422,
          "PINCODE_NOT_SERVICEABLE",
          `Destination pincode '${order.shippingAddress.pincode}' is not serviceable.`,
        );
      }

      if (!canTransitionOrder(order.orderStatus, orderStatus)) {
        throw new ApiError(
          409,
          "INVALID_TRANSITION",
          `Cannot create shipment and move order from '${order.orderStatus}' to '${orderStatus}'.`,
        );
      }

      const adapterResult = await defaultShippingAdapter.createShipment(order, {
        carrierName,
        trackingNumber,
        trackingUrl,
      });

      const now = new Date();
      const shipmentStatus: ShipmentStatus = orderStatus === "SHIPPED" ? "dispatched" : "label_created";

      const shipment = await ShipmentModel.create({
        orderId: order._id,
        provider: adapterResult.provider,
        providerShipmentId: adapterResult.providerShipmentId,
        carrierName: adapterResult.carrierName,
        trackingNumber: adapterResult.trackingNumber,
        trackingUrl: adapterResult.trackingUrl,
        status: shipmentStatus,
        ...(shipmentStatus === "dispatched" ? { dispatchedAt: now } : {}),
        events: [
          {
            status: shipmentStatus,
            description:
              shipmentStatus === "dispatched"
                ? "Shipment dispatched manually"
                : "Shipment label created manually",
            at: now,
          },
        ],
      });

      await OrderModel.updateOne(
        { _id: order._id, orderStatus: order.orderStatus },
        {
          $set: { orderStatus },
          $push: {
            statusHistory: {
              from: order.orderStatus,
              to: orderStatus,
              actorId: authUser.userId,
              reason: `Shipment created (${String(shipment._id)})`,
              at: now,
            },
          },
        },
      );

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "shipment.created",
        resource: `shipment:${shipment._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          orderId: String(order._id),
          carrierName,
          trackingNumber,
          status: shipmentStatus,
        },
      });

      if (orderStatus === "SHIPPED") {
        await enqueueNotification({
          userId: order.userId ?? "unknown",
          type: "order_shipped",
          template: "order_shipped",
          dedupeKey: `order_shipped:${String(order._id)}`,
          payload: {
            orderId: String(order._id),
            orderNumber: order.orderNumber,
            trackingNumber,
            carrierName,
          },
        });
      }

      sendSuccess(res, shipment, 201);
    } catch (err) {
      next(err);
    }
  },
);

adminShipmentRouter.patch(
  "/:id",
  requirePermission("business.shipping.manage"),
  validate(updateShipmentSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_SHIPMENT_ID", "Invalid shipment ID.");
      }

      const authUser = res.locals.authUser as AuthUser;
      const existing = await ShipmentModel.findById(req.params.id).lean<IShipment | null>();
      if (!existing) {
        throw new ApiError(404, "SHIPMENT_NOT_FOUND", "Shipment not found.");
      }

      const { carrierName, trackingNumber, trackingUrl, status, location, description } =
        req.body as {
          carrierName?: string;
          trackingNumber?: string;
          trackingUrl?: string;
          status?: ShipmentStatus;
          location?: string;
          description?: string;
        };

      const now = new Date();
      const setFields: Record<string, unknown> = {};
      if (carrierName !== undefined) setFields.carrierName = carrierName;
      if (trackingNumber !== undefined) setFields.trackingNumber = trackingNumber;
      if (trackingUrl !== undefined) setFields.trackingUrl = trackingUrl;
      if (status !== undefined) {
        setFields.status = status;
        if (status === "dispatched" && !existing.dispatchedAt) setFields.dispatchedAt = now;
        if (status === "delivered" && !existing.deliveredAt) setFields.deliveredAt = now;
      }

      const updateOps: Record<string, unknown> = { $set: setFields };
      if (status || description || location) {
        updateOps.$push = {
          events: {
            status: status ?? existing.status,
            ...(location ? { location } : {}),
            ...(description ? { description } : {}),
            at: now,
          },
        };
      }

      const updated = await ShipmentModel.findByIdAndUpdate(existing._id, updateOps, {
        new: true,
        runValidators: true,
      }).lean<IShipment | null>();

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "shipment.updated",
        resource: `shipment:${existing._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          before: { status: existing.status, trackingNumber: existing.trackingNumber },
          after: setFields,
        },
      });

      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);
