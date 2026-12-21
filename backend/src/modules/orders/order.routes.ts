import crypto from "node:crypto";
import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { OrderModel, type IOrder } from "./order.model.js";
import { IdempotencyRecordModel, type IIdempotencyRecord, hashOrderPayload, resolveOrderVariant } from "./idempotency.model.js";
import {
  calculateOrderTotalsMinor,
  fromMinorUnits,
  indianPhoneRegex,
  indianPincodeRegex,
  toMinorUnits,
  validateCouponDiscountMinor,
} from "./pricing.js";
import { env } from "../../config/env.js";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { CouponModel, type ICoupon } from "../coupons/coupon.model.js";
import { CouponRedemptionModel, releaseCouponRedemptionForOrder } from "../coupons/couponRedemption.model.js";
import { isCouponEligibleForProducts } from "../coupons/coupon.routes.js";
import { ReturnRequestModel } from "../returns/returnRequest.model.js";
import { enqueueNotification } from "../notifications/notification.service.js";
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
    if (req.body.paymentMethod === "cod" && !env.COD_ENABLED) {
      throw new ApiError(403, "COD_DISABLED", "Cash on Delivery is currently disabled.");
    }

    const userId = res.locals.authUser.userId as string;
    const idemKey = (
      req.header("idempotency-key")?.trim() ||
      req.header("x-idempotency-key")?.trim() ||
      req.body.idempotencyKey
    )?.trim();
    if (!idemKey || idemKey.length < 8) {
      throw new ApiError(400, "IDEMPOTENCY_KEY_REQUIRED", "A client-provided Idempotency-Key header (min 8 chars) is required.");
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
      categorySlug: string;
      size: string;
      color: string;
      quantity: number;
      unitPrice: number;
      unitPriceMinor: number;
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
      const unitPriceMinor =
        variant?.priceOverrideMinor ??
        product.salePriceMinor ??
        product.basePriceMinor ??
        toMinorUnits(variant?.priceOverride ?? product.salePrice ?? product.basePrice);
      lineItems.push({
        productId: product._id as mongoose.Types.ObjectId,
        variantSku: item.variantSku,
        name: product.name,
        categorySlug: product.categorySlug,
        size: variant?.size ?? "",
        color: variant?.color ?? "",
        quantity: item.quantity,
        unitPrice: fromMinorUnits(unitPriceMinor),
        unitPriceMinor,
        taxRate: product.taxRate ?? 12,
      });
    }

    const subtotalMinorPreview = lineItems.reduce((s, i) => s + i.unitPriceMinor * i.quantity, 0);
    let discountMinor = 0;
    let appliedCoupon: ICoupon | null = null;
    if (req.body.couponCode) {
      const coupon = await CouponModel.findOne({ code: req.body.couponCode }).lean<ICoupon | null>();
      const productRefs = lineItems.map((i) => ({ id: String(i.productId), categorySlug: i.categorySlug }));
      if (coupon && isCouponEligibleForProducts(coupon, productRefs)) {
        discountMinor = validateCouponDiscountMinor(coupon, subtotalMinorPreview);
        if (discountMinor > 0) {
          appliedCoupon = coupon;
        }
      }
    }

    const summary = calculateOrderTotalsMinor(
      lineItems.map((i) => ({ unitPriceMinor: i.unitPriceMinor, quantity: i.quantity, taxRate: i.taxRate })),
      discountMinor,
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

        const orderItems = lineItems.map(({ categorySlug: _cat, ...rest }) => rest);
        const orderNumber = `ME-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
        const [created] = await OrderModel.create(
          [
            {
              orderNumber,
              userId,
              items: orderItems,
              shippingAddress: req.body.shippingAddress,
              subtotal: fromMinorUnits(summary.subtotalMinor),
              subtotalMinor: summary.subtotalMinor,
              discount: fromMinorUnits(summary.discountMinor),
              discountMinor: summary.discountMinor,
              taxAmount: fromMinorUnits(summary.taxAmountMinor),
              taxAmountMinor: summary.taxAmountMinor,
              shippingCost: fromMinorUnits(summary.shippingCostMinor),
              shippingCostMinor: summary.shippingCostMinor,
              total: fromMinorUnits(summary.totalMinor),
              totalMinor: summary.totalMinor,
              currency: summary.currency,
              couponCode: appliedCoupon ? appliedCoupon.code : undefined,
              paymentMethod: req.body.paymentMethod,
              orderStatus: "PENDING_PAYMENT",
              paymentStatus: "pending",
              statusHistory: [{ from: "NONE", to: "PENDING_PAYMENT", actorId: userId, reason: "Order created", at: new Date() }],
            },
          ],
          { session },
        );

        if (appliedCoupon && summary.discountMinor > 0) {
          if (appliedCoupon.perUserLimit !== undefined) {
            const userRedemptions = await CouponRedemptionModel.countDocuments({
              couponId: appliedCoupon._id,
              userId,
              status: "redeemed",
            }).session(session);
            if (userRedemptions >= appliedCoupon.perUserLimit) {
              throw new ApiError(
                409,
                "COUPON_USER_LIMIT_REACHED",
                "You have reached the maximum usage limit for this coupon.",
              );
            }
          }

          const redeemedCoupon = await CouponModel.findOneAndUpdate(
            {
              code: appliedCoupon.code,
              isActive: true,
              $or: [
                { usageLimit: { $exists: false } },
                { usageLimit: null },
                { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
              ],
            },
            { $inc: { usedCount: 1 } },
            { new: true, session },
          );

          if (!redeemedCoupon) {
            throw new ApiError(409, "COUPON_EXHAUSTED", "Coupon is no longer available or usage limit has been reached.");
          }

          await CouponRedemptionModel.create(
            [
              {
                couponId: redeemedCoupon._id,
                code: redeemedCoupon.code,
                userId,
                orderId: created._id,
                discountAmountMinor: summary.discountMinor,
                status: "redeemed",
                redeemedAt: new Date(),
              },
            ],
            { session },
          );
        }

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
    if (!canTransitionOrder(existing.orderStatus, "CANCELLED")) {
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
            orderStatus: { $in: ["PENDING_PAYMENT", "CANCELLATION_REQUESTED", "PAYMENT_REVIEW"] },
            paymentStatus: { $ne: "captured" },
          },
          {
            $set: { orderStatus: "CANCELLED" },
            $push: {
              statusHistory: {
                from: existing.orderStatus,
                to: "CANCELLED",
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

        await releaseCouponRedemptionForOrder(order._id as mongoose.Types.ObjectId, session);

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

const cancelRequestSchema = z.object({
  body: z.object({
    reason: z.string().trim().max(500).optional(),
  }),
});

orderRouter.post("/:id/cancel-request", validate(cancelRequestSchema), async (req, res, next) => {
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
    if (!canTransitionOrder(existing.orderStatus, "CANCELLATION_REQUESTED")) {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        `Order in status '${existing.orderStatus}' cannot request cancellation.`,
      );
    }

    const reason = (req.body.reason as string | undefined) ?? "Cancellation requested by customer";
    const updated = await OrderModel.findOneAndUpdate(
      {
        _id: req.params.id,
        userId,
        orderStatus: existing.orderStatus,
      },
      {
        $set: { orderStatus: "CANCELLATION_REQUESTED" },
        $push: {
          statusHistory: {
            from: existing.orderStatus,
            to: "CANCELLATION_REQUESTED",
            actorId: userId,
            reason,
            at: new Date(),
          },
        },
      },
      { new: true },
    ).lean<IOrder | null>();

    if (!updated) {
      throw new ApiError(409, "ORDER_STATE_CONFLICT", "Order state changed concurrently.");
    }
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

const createReturnSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          variantSku: z.string().trim().min(1).max(64),
          quantity: z.number().int().min(1).max(20),
          condition: z.string().trim().max(120).optional(),
        }),
      )
      .min(1),
    reason: z.string().trim().min(3).max(500),
  }),
});

orderRouter.post("/:id/returns", validate(createReturnSchema), async (req, res, next) => {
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
    if (order.orderStatus !== "DELIVERED" && order.orderStatus !== "RETURN_REQUESTED") {
      throw new ApiError(
        409,
        "ORDER_NOT_DELIVERED",
        `Returns are only allowed for delivered orders (current status: '${order.orderStatus}').`,
      );
    }

    const deliveredEvent = [...(order.statusHistory ?? [])]
      .reverse()
      .find((h) => h.to === "DELIVERED");
    const deliveredAt = deliveredEvent?.at ? new Date(deliveredEvent.at) : new Date(order.updatedAt ?? order.createdAt);
    const windowMs = env.RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
    if (Date.now() - deliveredAt.getTime() > windowMs) {
      throw new ApiError(
        422,
        "RETURN_WINDOW_EXPIRED",
        `The ${env.RETURN_WINDOW_DAYS}-day return window for this order has expired.`,
      );
    }

    const existingReturns = await ReturnRequestModel.find({
      orderId: order._id,
      status: { $ne: "rejected" },
    }).lean();

    const alreadyReturnedBySku = new Map<string, number>();
    for (const r of existingReturns) {
      for (const item of r.items) {
        alreadyReturnedBySku.set(
          item.variantSku,
          (alreadyReturnedBySku.get(item.variantSku) ?? 0) + item.quantity,
        );
      }
    }

    const returnItems: Array<{
      productId: mongoose.Types.ObjectId;
      variantSku: string;
      quantity: number;
      unitPriceMinor: number;
      condition?: string;
    }> = [];

    for (const reqItem of req.body.items as Array<{
      variantSku: string;
      quantity: number;
      condition?: string;
    }>) {
      const orderLine = order.items.find((l) => l.variantSku === reqItem.variantSku);
      if (!orderLine) {
        throw new ApiError(
          422,
          "ITEM_NOT_IN_ORDER",
          `Variant SKU '${reqItem.variantSku}' was not found in this order.`,
        );
      }
      const alreadyQty = alreadyReturnedBySku.get(reqItem.variantSku) ?? 0;
      const remainingQty = orderLine.quantity - alreadyQty;
      if (reqItem.quantity > remainingQty) {
        throw new ApiError(
          422,
          "INVALID_RETURN_QUANTITY",
          `Cannot return ${reqItem.quantity} unit(s) of '${reqItem.variantSku}'; only ${remainingQty} remaining.`,
        );
      }
      alreadyReturnedBySku.set(reqItem.variantSku, alreadyQty + reqItem.quantity);

      returnItems.push({
        productId: orderLine.productId,
        variantSku: orderLine.variantSku,
        quantity: reqItem.quantity,
        unitPriceMinor: orderLine.unitPriceMinor ?? toMinorUnits(orderLine.unitPrice),
        ...(reqItem.condition ? { condition: reqItem.condition } : {}),
      });
    }

    const created = await ReturnRequestModel.create({
      orderId: order._id,
      userId,
      items: returnItems,
      reason: req.body.reason,
      status: "requested",
      requestedBy: userId,
    });

    if (canTransitionOrder(order.orderStatus, "RETURN_REQUESTED")) {
      await OrderModel.updateOne(
        { _id: order._id, orderStatus: "DELIVERED" },
        {
          $set: { orderStatus: "RETURN_REQUESTED" },
          $push: {
            statusHistory: {
              from: "DELIVERED",
              to: "RETURN_REQUESTED",
              actorId: userId,
              reason: `Return requested (${String(created._id)})`,
              at: new Date(),
            },
          },
        },
      );
    }

    await enqueueNotification({
      userId,
      type: "return_updated",
      template: "return_updated",
      dedupeKey: `return_updated:${String(created._id)}:requested`,
      payload: {
        orderId: String(order._id),
        returnRequestId: String(created._id),
        status: "requested",
      },
    });

    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});
