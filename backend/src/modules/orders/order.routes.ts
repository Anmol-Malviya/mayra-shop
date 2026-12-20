import crypto from "node:crypto";
import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { OrderModel, type IOrder } from "./order.model.js";
import { IdempotencyRecordModel, type IIdempotencyRecord, hashOrderPayload, resolveOrderVariant } from "./idempotency.model.js";
import { calculateOrderTotals, indianPhoneRegex, indianPincodeRegex, validateCouponDiscount } from "./pricing.js";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { CouponModel, type ICoupon } from "../coupons/coupon.model.js";
import { InventoryReservationModel } from "../inventory/reservation.model.js";
import { releaseReservationOnce, reserveStockAtomically } from "../inventory/reservation.service.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { canTransitionOrder } from "../../utils/stateMachines.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const orderRouter = Router();

const createOrderSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"),
          variantSku: z.string().min(1).max(64),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .min(1),
    shippingAddress: z.object({
      fullName: z.string().min(2).max(120),
      phone: z.string().regex(indianPhoneRegex, "Invalid 10-digit Indian phone number"),
      line1: z.string().min(3).max(200),
      line2: z.string().max(200).optional(),
      city: z.string().min(2).max(100),
      state: z.string().min(2).max(100),
      pincode: z.string().regex(indianPincodeRegex, "Invalid 6-digit Indian PIN code"),
      country: z.string().default("IN"),
    }),
    couponCode: z.string().trim().toUpperCase().max(40).optional(),
    paymentMethod: z.enum(["razorpay", "cod"]).default("razorpay"),
    idempotencyKey: z.string().min(8).max(128).optional(),
  }),
});

orderRouter.use(requireAuth);

orderRouter.get("/", async (_req, res, next) => {
  try {
    const userId = res.locals.authUser.userId as string;
    const orders = await OrderModel.find({ userId }).sort({ createdAt: -1 }).limit(50).lean();
    sendSuccess(res, orders);
  } catch (err) {
    next(err);
  }
});

orderRouter.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_ORDER_ID", "Invalid order ID.");
    }
    const userId = res.locals.authUser.userId as string;
    const order = await OrderModel.findById(req.params.id).lean<IOrder | null>();
    if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
    if (order.userId !== userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this order.");
    }
    sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
});

orderRouter.post("/", validate(createOrderSchema), async (req, res, next) => {
  try {
    const userId = res.locals.authUser.userId as string;
    const idemKey = (req.header("x-idempotency-key")?.trim() || req.body.idempotencyKey)?.trim();
    if (!idemKey || idemKey.length < 8) {
      throw new ApiError(400, "IDEMPOTENCY_KEY_REQUIRED", "A client-provided idempotency key (min 8 chars) is required.");
    }

    const requestHash = hashOrderPayload({
      items: req.body.items,
      shippingAddress: req.body.shippingAddress,
      couponCode: req.body.couponCode ?? null,
      paymentMethod: req.body.paymentMethod,
    });

    const existingIdem = await IdempotencyRecordModel.findOne({ userId, key: idemKey }).lean<IIdempotencyRecord | null>();
    if (existingIdem) {
      if (existingIdem.requestHash !== requestHash) {
        throw new ApiError(409, "IDEMPOTENCY_KEY_MISMATCH", "Idempotency key was already used with a different payload.");
      }
      const existingOrderId = existingIdem.orderId;
      if (existingOrderId) {
        const existingOrder = await OrderModel.findById(existingOrderId).lean();
        if (existingOrder) {
          sendSuccess(res, existingOrder, 200, { idempotentReplay: true });
          return;
        }
      }
      throw new ApiError(409, "ORDER_IN_PROGRESS", "An order with this idempotency key is already being processed.");
    }

    try {
      await IdempotencyRecordModel.create({ userId, key: idemKey, requestHash, status: "pending" });
    } catch (err: unknown) {
      const mongoErr = err as { code?: number };
      if (mongoErr?.code === 11000) {
        const concurrent = await IdempotencyRecordModel.findOne({ userId, key: idemKey }).lean<IIdempotencyRecord | null>();
        if (concurrent) {
          if (concurrent.requestHash !== requestHash) {
            throw new ApiError(409, "IDEMPOTENCY_KEY_MISMATCH", "Idempotency key was already used with a different payload.");
          }
          if (concurrent.orderId) {
            const existingOrder = await OrderModel.findById(concurrent.orderId).lean();
            if (existingOrder) {
              sendSuccess(res, existingOrder, 200, { idempotentReplay: true });
              return;
            }
          }
        }
        throw new ApiError(409, "ORDER_IN_PROGRESS", "An order with this idempotency key is already being processed.");
      }
      throw err;
    }

    const lineItems: Array<{
      productId: mongoose.Types.ObjectId;
      variantSku: string;
      name: string;
      size: string;
      color: string;
      quantity: number;
      unitPrice: number;
      taxRate: number;
    }> = [];

    for (const item of req.body.items) {
      const product = await ProductModel.findOne({ _id: item.productId, status: "published" }).lean<IProduct | null>();
      if (!product) {
        throw new ApiError(404, "PRODUCT_NOT_FOUND", `Product ${item.productId} is unavailable.`);
      }
      const resolved = resolveOrderVariant(product.variants, item.variantSku);
      if (!resolved.ok) {
        throw new ApiError(resolved.code === "VARIANT_NOT_FOUND" ? 404 : 409, resolved.code, resolved.message);
      }
      const variant = resolved.variant;
      const unitPrice = variant?.priceOverride ?? product.salePrice ?? product.basePrice;
      lineItems.push({
        productId: product._id as mongoose.Types.ObjectId,
        variantSku: item.variantSku,
        name: product.name,
        size: variant?.size ?? "",
        color: variant?.color ?? "",
        quantity: item.quantity,
        unitPrice,
        taxRate: product.taxRate ?? 12,
      });
    }

    const subtotalPreview = lineItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    let discount = 0;
    if (req.body.couponCode) {
      const coupon = await CouponModel.findOne({ code: req.body.couponCode }).lean<ICoupon | null>();
      discount = validateCouponDiscount(coupon, subtotalPreview);
    }

    const summary = calculateOrderTotals(
      lineItems.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity, taxRate: i.taxRate })),
      discount,
      0,
    );

    let createdOrder: IOrder | null = null;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const reservedIds: string[] = [];
        for (let idx = 0; idx < lineItems.length; idx += 1) {
          const line = lineItems[idx];
          const reservation = await reserveStockAtomically({
            productId: String(line.productId),
            variantSku: line.variantSku,
            quantity: line.quantity,
            idempotencyKey: `${idemKey}:${idx}:${line.variantSku}`,
            actorId: userId,
            session,
          });
          reservedIds.push(String(reservation._id));
        }

        const orderNumber = `ME-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
        const [created] = await OrderModel.create(
          [
            {
              orderNumber,
              userId,
              items: lineItems,
              shippingAddress: req.body.shippingAddress,
              subtotal: summary.subtotal,
              discount: summary.discount,
              taxAmount: summary.taxAmount,
              shippingCost: summary.shippingCost,
              total: summary.total,
              currency: "INR",
              couponCode: discount > 0 ? req.body.couponCode : undefined,
              paymentMethod: req.body.paymentMethod,
              orderStatus: "pending",
              paymentStatus: "pending",
              statusHistory: [{ from: "none", to: "pending", actorId: userId, reason: "Order created", at: new Date() }],
            },
          ],
          { session },
        );

        await InventoryReservationModel.updateMany(
          { _id: { $in: reservedIds } },
          { $set: { orderId: created._id } },
          { session },
        );

        await IdempotencyRecordModel.updateOne(
          { userId, key: idemKey },
          { $set: { status: "completed", orderId: created._id } },
          { session },
        );

        createdOrder = created;
      });

      sendSuccess(res, createdOrder, 201);
    } catch (err) {
      await IdempotencyRecordModel.updateOne(
        { userId, key: idemKey, status: "pending" },
        { $set: { status: "failed" } },
      );
      throw err;
    } finally {
      await session.endSession();
    }
  } catch (err) {
    next(err);
  }
});

orderRouter.post("/:id/cancel", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_ORDER_ID", "Invalid order ID.");
    }
    const userId = res.locals.authUser.userId as string;
    const existing = await OrderModel.findById(req.params.id).lean<IOrder | null>();
    if (!existing) throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
    if (existing.userId !== userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this order.");
    }
    if (existing.paymentStatus === "captured") {
      throw new ApiError(409, "ORDER_REQUIRES_REFUND_FLOW", "Paid orders must be cancelled through the refund workflow.");
    }
    if (!canTransitionOrder(existing.orderStatus, "cancelled")) {
      throw new ApiError(409, "INVALID_TRANSITION", `Order in status '${existing.orderStatus}' cannot be cancelled.`);
    }

    const session = await mongoose.startSession();
    try {
      let cancelledOrder: IOrder | null = null;
      await session.withTransaction(async () => {
        const order = await OrderModel.findOneAndUpdate(
          {
            _id: req.params.id,
            userId,
            orderStatus: { $in: ["pending", "confirmed", "processing", "packed"] },
            paymentStatus: { $ne: "captured" },
          },
          {
            $set: { orderStatus: "cancelled" },
            $push: {
              statusHistory: {
                from: existing.orderStatus,
                to: "cancelled",
                actorId: userId,
                reason: "Cancelled by customer",
                at: new Date(),
              },
            },
          },
          { new: true, session },
        ).lean<IOrder | null>();

        if (!order) {
          throw new ApiError(409, "ORDER_STATE_CONFLICT", "Order could not be cancelled due to a concurrent state change.");
        }

        const activeReservations = await InventoryReservationModel.find({
          orderId: order._id,
          status: "ACTIVE",
        })
          .session(session)
          .lean();
        for (const r of activeReservations) {
          await releaseReservationOnce(String(r._id), "RELEASED", session, userId);
        }

        cancelledOrder = order;
      });

      sendSuccess(res, cancelledOrder);
    } finally {
      await session.endSession();
    }
  } catch (err) {
    next(err);
  }
});
