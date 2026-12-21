import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import { env } from "../../config/env.js";
import { OrderModel, type IOrder } from "../orders/order.model.js";
import { PaymentModel, type IPayment } from "./payment.model.js";
import { InventoryReservationModel } from "../inventory/reservation.model.js";
import { confirmReservationOnce } from "../inventory/reservation.service.js";
import { verifyRazorpayPaymentSignature } from "./razorpay.verify.js";
import { reconcileProviderPayment } from "./reconciliation.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { hasPermission } from "../../middleware/rbac.js";
import { enqueueNotification } from "../notifications/notification.service.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";
import { validate } from "../../middleware/validate.js";

export const paymentRouter = Router();

const createOrderSchema = z.object({
  body: z.object({
    orderId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid orderId"),
  }),
});

const verifySchema = z.object({
  body: z.object({
    orderId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid orderId"),
    razorpayOrderId: z.string().min(1),
    razorpayPaymentId: z.string().min(1),
    razorpaySignature: z.string().min(1),
  }),
});

paymentRouter.use(requireAuth);

paymentRouter.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_PAYMENT_ID", "Invalid payment ID.");
    }

    const authUser = res.locals.authUser as AuthUser;
    const payment = await PaymentModel.findById(req.params.id)
      .select(
        "_id orderId userId provider providerOrderId providerPaymentId amountMinor currency status verificationMeta failureReason rawEventIds createdAt updatedAt",
      )
      .lean<IPayment | null>();

    if (!payment) {
      throw new ApiError(404, "PAYMENT_NOT_FOUND", "Payment not found.");
    }

    const canReadAny = hasPermission(authUser.role, "business.payments.read", authUser.permissions);
    if (!canReadAny && payment.userId !== authUser.userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this payment.");
    }

    sendSuccess(res, payment);
  } catch (err) {
    next(err);
  }
});

paymentRouter.post("/create-order", validate(createOrderSchema), async (req, res, next) => {
  try {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new ApiError(503, "RAZORPAY_NOT_CONFIGURED", "Razorpay credentials are not configured.");
    }

    const userId = res.locals.authUser.userId as string;
    const order = await OrderModel.findById(req.body.orderId).lean<IOrder | null>();
    if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
    if (order.userId !== userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this order.");
    }
    if (order.orderStatus === "CANCELLED") {
      throw new ApiError(409, "ORDER_CANCELLED", "Cannot create payment for a cancelled order.");
    }
    if (order.paymentStatus === "captured" || order.paymentStatus === "refunded") {
      throw new ApiError(409, "ORDER_ALREADY_PAID", "Order payment is already completed.");
    }
    const amountMinor = order.totalMinor ?? Math.round(order.total * 100);
    if (order.razorpayOrderId) {
      sendSuccess(res, {
        orderId: order._id,
        razorpayOrderId: order.razorpayOrderId,
        amount: amountMinor,
        amountMinor,
        currency: order.currency || "INR",
        keyId: env.RAZORPAY_KEY_ID,
      });
      return;
    }

    const razorpay = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });

    const rzpOrder = await razorpay.orders.create({
      amount: amountMinor,
      currency: order.currency || "INR",
      receipt: order.orderNumber,
    });

    const persisted = await OrderModel.findOneAndUpdate(
      { _id: order._id, razorpayOrderId: { $exists: false } },
      { $set: { razorpayOrderId: rzpOrder.id } },
      { new: true },
    ).lean<IOrder | null>();

    const canonicalOrder = persisted ?? (await OrderModel.findById(order._id).lean<IOrder | null>());
    if (!canonicalOrder?.razorpayOrderId) {
      throw new ApiError(500, "PAYMENT_ORDER_PERSIST_FAILED", "Failed to persist Razorpay order ID.");
    }

    const canonicalAmountMinor = canonicalOrder.totalMinor ?? Math.round(canonicalOrder.total * 100);
    await PaymentModel.findOneAndUpdate(
      { providerOrderId: canonicalOrder.razorpayOrderId },
      {
        $setOnInsert: {
          orderId: canonicalOrder._id,
          userId: canonicalOrder.userId ?? userId,
          provider: "razorpay",
          providerOrderId: canonicalOrder.razorpayOrderId,
          amountMinor: canonicalAmountMinor,
          currency: canonicalOrder.currency || "INR",
          status: "pending",
          rawEventIds: [],
        },
      },
      { upsert: true, new: true },
    );

    sendSuccess(res, {
      orderId: canonicalOrder._id,
      razorpayOrderId: canonicalOrder.razorpayOrderId,
      amount: canonicalAmountMinor,
      amountMinor: canonicalAmountMinor,
      currency: canonicalOrder.currency || "INR",
      keyId: env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    next(err);
  }
});

paymentRouter.post("/verify", validate(verifySchema), async (req, res, next) => {
  try {
    if (!env.RAZORPAY_KEY_SECRET) {
      throw new ApiError(503, "RAZORPAY_NOT_CONFIGURED", "Razorpay credentials are not configured.");
    }

    const userId = res.locals.authUser.userId as string;
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const existing = await OrderModel.findById(orderId).lean<IOrder | null>();
    if (!existing) throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");
    if (existing.userId !== userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this order.");
    }
    if (existing.razorpayOrderId !== razorpayOrderId) {
      throw new ApiError(400, "ORDER_MISMATCH", "Razorpay order ID does not match internal order.");
    }
    if (existing.orderStatus === "CANCELLED") {
      throw new ApiError(409, "ORDER_CANCELLED", "Cannot mark a cancelled order as paid.");
    }

    const isValid = verifyRazorpayPaymentSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      env.RAZORPAY_KEY_SECRET,
    );
    if (!isValid) {
      throw new ApiError(400, "INVALID_SIGNATURE", "Payment signature verification failed.");
    }

    if (existing.paymentStatus === "captured") {
      if (existing.razorpayPaymentId && existing.razorpayPaymentId !== razorpayPaymentId) {
        throw new ApiError(409, "PAYMENT_ID_MISMATCH", "Payment ID does not match the captured payment for this order.");
      }
      sendSuccess(res, { verified: true, alreadyConfirmed: true, order: existing });
      return;
    }

    if (!env.RAZORPAY_KEY_ID) {
      throw new ApiError(503, "RAZORPAY_NOT_CONFIGURED", "Razorpay key ID is not configured.");
    }

    const razorpay = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
    const providerPayment = await razorpay.payments.fetch(razorpayPaymentId);
    const reconciliation = reconcileProviderPayment({
      internalTotalRupees: existing.total,
      internalCurrency: existing.currency || "INR",
      expectedRazorpayOrderId: razorpayOrderId,
      providerPayment: {
        id: providerPayment.id,
        order_id: providerPayment.order_id,
        amount: Number(providerPayment.amount),
        currency: providerPayment.currency,
        status: providerPayment.status,
      },
    });
    if (!reconciliation.ok) {
      throw new ApiError(409, reconciliation.reason ?? "RECONCILIATION_FAILED", "Provider payment reconciliation failed.");
    }

    const session = await mongoose.startSession();
    let updated: IOrder | null = null;
    try {
      await session.withTransaction(async () => {
        updated = await OrderModel.findOneAndUpdate(
          {
            _id: orderId,
            userId,
            razorpayOrderId,
            paymentStatus: { $nin: ["captured", "refunded", "partially_refunded"] },
            orderStatus: { $ne: "CANCELLED" },
          },
          {
            $set: {
              paymentStatus: "captured",
              orderStatus: "CONFIRMED",
              razorpayPaymentId,
            },
            $push: {
              statusHistory: {
                from: existing.orderStatus,
                to: "CONFIRMED",
                actorId: userId,
                reason: "Razorpay signature verified",
                at: new Date(),
              },
            },
          },
          { new: true, session },
        ).lean<IOrder | null>();

        if (!updated) {
          const latest = await OrderModel.findById(orderId).session(session).lean<IOrder | null>();
          if (latest?.paymentStatus === "captured" && latest.razorpayPaymentId === razorpayPaymentId) {
            updated = latest;
            return;
          }
          throw new ApiError(409, "ORDER_STATE_CONFLICT", "Order state changed concurrently; retry reconciliation.");
        }

        const verifyAmountMinor = updated.totalMinor ?? Math.round(updated.total * 100);
        await PaymentModel.findOneAndUpdate(
          { providerOrderId: razorpayOrderId },
          {
            $set: {
              orderId: updated._id,
              userId: updated.userId ?? userId,
              provider: "razorpay",
              providerOrderId: razorpayOrderId,
              providerPaymentId: razorpayPaymentId,
              amountMinor: verifyAmountMinor,
              currency: updated.currency || "INR",
              status: "captured",
              "verificationMeta.signatureVerified": true,
              "verificationMeta.reconciledAt": new Date(),
              ...(providerPayment.method ? { "verificationMeta.method": String(providerPayment.method) } : {}),
            },
          },
          { upsert: true, new: true, session },
        );

        const activeReservations = await InventoryReservationModel.find({
          orderId: updated._id,
          status: "ACTIVE",
        })
          .session(session)
          .lean();

        for (const r of activeReservations) {
          await confirmReservationOnce(String(r._id), session, userId);
        }
      });
    } finally {
      await session.endSession();
    }

    if (updated) {
      const confirmed = updated as IOrder;
      await enqueueNotification({
        userId: confirmed.userId ?? userId,
        type: "order_confirmed",
        template: "order_confirmed",
        dedupeKey: `order_confirmed:${String(confirmed._id)}`,
        payload: { orderId: String(confirmed._id), orderNumber: confirmed.orderNumber },
      });
    }

    sendSuccess(res, { verified: true, order: updated });
  } catch (err) {
    next(err);
  }
});
