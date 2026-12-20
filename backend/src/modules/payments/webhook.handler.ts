import crypto from "node:crypto";
import mongoose from "mongoose";
import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { WebhookEventModel } from "./webhookEvent.model.js";
import { verifyRazorpayWebhookSignature } from "./razorpay.verify.js";
import { canApplyPaymentEvent } from "./reconciliation.js";
import { OrderModel, type IOrder } from "../orders/order.model.js";
import { InventoryReservationModel } from "../inventory/reservation.model.js";
import { confirmReservationOnce, releaseReservationOnce } from "../inventory/reservation.service.js";
import { sendError, sendSuccess } from "../../utils/response.js";

export async function handleRazorpayWebhook(req: Request, res: Response): Promise<void> {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    sendError(res, 503, "WEBHOOK_NOT_CONFIGURED", "Razorpay webhook secret is not configured.");
    return;
  }

  const rawBody = req.body;
  if (!Buffer.isBuffer(rawBody)) {
    sendError(res, 400, "INVALID_BODY", "Expected raw request body buffer.");
    return;
  }

  const signature = req.header("x-razorpay-signature") ?? "";
  if (!verifyRazorpayWebhookSignature(rawBody, signature, env.RAZORPAY_WEBHOOK_SECRET)) {
    sendError(res, 400, "INVALID_WEBHOOK_SIGNATURE", "Invalid Razorpay webhook signature.");
    return;
  }

  const eventId = req.header("x-razorpay-event-id")?.trim();
  const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
  const effectiveEventId = eventId || `sha256:${payloadHash}`;

  let payload: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string } } } };
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    sendError(res, 400, "INVALID_JSON", "Malformed webhook JSON payload.");
    return;
  }

  const eventType = payload.event ?? "unknown";

  try {
    await WebhookEventModel.create({
      eventId: effectiveEventId,
      provider: "razorpay",
      eventType,
      status: "processing",
      payloadHash,
    });
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      sendSuccess(res, { duplicate: true, eventId: effectiveEventId });
      return;
    }
    logger.error({ err, eventId: effectiveEventId }, "Failed to persist webhook event");
    sendError(res, 500, "WEBHOOK_PERSIST_ERROR", "Could not durably record webhook event.");
    return;
  }

  try {
    const entity = payload.payload?.payment?.entity;
    if ((eventType === "payment.captured" || eventType === "payment.failed") && entity?.order_id) {
      const order = await OrderModel.findOne({ razorpayOrderId: entity.order_id }).lean<IOrder | null>();
      if (order && canApplyPaymentEvent(order.paymentStatus, eventType)) {
        const session = await mongoose.startSession();
        try {
          await session.withTransaction(async () => {
            if (eventType === "payment.captured" && entity.id) {
              const updatedOrder = await OrderModel.findOneAndUpdate(
                {
                  _id: order._id,
                  paymentStatus: { $nin: ["captured", "refunded", "partially_refunded", "disputed"] },
                  orderStatus: { $ne: "cancelled" },
                },
                {
                  $set: {
                    paymentStatus: "captured",
                    orderStatus: "confirmed",
                    razorpayPaymentId: entity.id,
                  },
                  $push: {
                    statusHistory: {
                      from: order.orderStatus,
                      to: "confirmed",
                      reason: `Webhook ${eventType} (${effectiveEventId})`,
                      at: new Date(),
                    },
                  },
                },
                { new: true, session },
              ).lean<IOrder | null>();

              if (updatedOrder) {
                const activeReservations = await InventoryReservationModel.find({
                  orderId: updatedOrder._id,
                  status: "ACTIVE",
                })
                  .session(session)
                  .lean();
                for (const r of activeReservations) {
                  await confirmReservationOnce(String(r._id), session, "razorpay_webhook");
                }
              }
            } else if (eventType === "payment.failed") {
              const updatedOrder = await OrderModel.findOneAndUpdate(
                {
                  _id: order._id,
                  paymentStatus: { $nin: ["captured", "refunded", "partially_refunded", "disputed"] },
                },
                {
                  $set: { paymentStatus: "failed" },
                  $push: {
                    statusHistory: {
                      from: order.orderStatus,
                      to: order.orderStatus,
                      reason: `Webhook ${eventType} (${effectiveEventId})`,
                      at: new Date(),
                    },
                  },
                },
                { new: true, session },
              ).lean<IOrder | null>();

              if (updatedOrder) {
                const activeReservations = await InventoryReservationModel.find({
                  orderId: updatedOrder._id,
                  status: "ACTIVE",
                })
                  .session(session)
                  .lean();
                for (const r of activeReservations) {
                  await releaseReservationOnce(String(r._id), "RELEASED", session, "razorpay_webhook");
                }
              }
            }
          });
        } finally {
          await session.endSession();
        }
      }
    }

    await WebhookEventModel.updateOne(
      { eventId: effectiveEventId },
      { $set: { status: "processed", processedAt: new Date() } },
    );
    sendSuccess(res, { received: true, eventId: effectiveEventId });
  } catch (err: unknown) {
    await WebhookEventModel.updateOne(
      { eventId: effectiveEventId },
      { $set: { status: "failed", errorMessage: err instanceof Error ? err.message : "Processing failed" } },
    );
    logger.error({ err, eventId: effectiveEventId }, "Webhook event processing failed");
    sendError(res, 500, "WEBHOOK_PROCESSING_ERROR", "Failed to process webhook event.");
  }
}
