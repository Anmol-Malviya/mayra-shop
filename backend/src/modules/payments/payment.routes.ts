import { Router } from "express";
import { z } from "zod";
import Razorpay from "razorpay";
import { env } from "../../config/env.js";
import { OrderModel, type IOrder } from "../orders/order.model.js";
import { verifyRazorpayPaymentSignature, verifyRazorpayWebhookSignature } from "./razorpay.verify.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";
import { validate } from "../../middleware/validate.js";

export const paymentRouter = Router();

const createOrderSchema = z.object({
  body: z.object({
    orderId: z.string().min(1),
  }),
});

const verifySchema = z.object({
  body: z.object({
    orderId: z.string().min(1),
    razorpayOrderId: z.string().min(1),
    razorpayPaymentId: z.string().min(1),
    razorpaySignature: z.string().min(1),
  }),
});

const processedWebhookEvents = new Set<string>();

paymentRouter.post("/create-order", validate(createOrderSchema), async (req, res, next) => {
  try {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new ApiError(503, "RAZORPAY_NOT_CONFIGURED", "Razorpay credentials are not configured.");
    }

    const order = await OrderModel.findById(req.body.orderId).lean<IOrder | null>();
    if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "Order not found.");

    const razorpay = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });

    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(order.total * 100),
      currency: order.currency || "INR",
      receipt: order.orderNumber,
    });

    await OrderModel.findByIdAndUpdate(order._id, { razorpayOrderId: rzpOrder.id });

    sendSuccess(res, {
      orderId: order._id,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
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

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    const isValid = verifyRazorpayPaymentSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      env.RAZORPAY_KEY_SECRET,
    );

    if (!isValid) {
      throw new ApiError(400, "INVALID_SIGNATURE", "Payment signature verification failed.");
    }

    const updated = await OrderModel.findOneAndUpdate(
      { _id: orderId, razorpayOrderId, paymentStatus: { $ne: "captured" } },
      {
        $set: {
          paymentStatus: "captured",
          orderStatus: "confirmed",
          razorpayPaymentId,
        },
        $push: {
          statusHistory: { from: "pending", to: "confirmed", reason: "Razorpay signature verified", at: new Date() },
        },
      },
      { new: true },
    ).lean();

    sendSuccess(res, { verified: true, order: updated });
  } catch (err) {
    next(err);
  }
});

paymentRouter.post("/webhook", (req, res, next) => {
  try {
    const signature = req.header("x-razorpay-signature") ?? "";
    const eventId = req.header("x-razorpay-event-id") ?? "";
    const rawBody = JSON.stringify(req.body ?? {});

    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      throw new ApiError(503, "WEBHOOK_NOT_CONFIGURED", "Razorpay webhook secret is not configured.");
    }

    if (!verifyRazorpayWebhookSignature(rawBody, signature, env.RAZORPAY_WEBHOOK_SECRET)) {
      throw new ApiError(400, "INVALID_WEBHOOK_SIGNATURE", "Invalid Razorpay webhook signature.");
    }

    if (eventId && processedWebhookEvents.has(eventId)) {
      sendSuccess(res, { duplicate: true });
      return;
    }
    if (eventId) processedWebhookEvents.add(eventId);

    sendSuccess(res, { received: true });
  } catch (err) {
    next(err);
  }
});
