import crypto from "node:crypto";
import mongoose from "mongoose";
import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { WebhookEventModel } from "./webhookEvent.model.js";
import { verifyRazorpayWebhookSignature } from "./razorpay.verify.js";
import { canApplyPaymentEvent, reconcileProviderPayment } from "./reconciliation.js";
import { OrderModel, type IOrder } from "../orders/order.model.js";
import { PaymentModel, type IPayment } from "./payment.model.js";
import { RefundModel } from "./refund.model.js";
import { InventoryReservationModel } from "../inventory/reservation.model.js";
import { confirmReservationOnce, releaseReservationOnce } from "../inventory/reservation.service.js";
import { enqueueNotification } from "../notifications/notification.service.js";
import { recordSecurityEvent } from "../security/security.service.js";
import { sendError, sendSuccess } from "../../utils/response.js";

const STALE_PROCESSING_MS = 5 * 60 * 1000;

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
    recordSecurityEvent({
      category: "invalid_webhook_signature",
      severity: "HIGH",
      requestId: res.locals.requestId as string | undefined,
      resource: req.originalUrl,
      metadata: { provider: "razorpay" },
    });
    sendError(res, 400, "INVALID_WEBHOOK_SIGNATURE", "Invalid Razorpay webhook signature.");
    return;
  }

  const eventId = req.header("x-razorpay-event-id")?.trim();
  const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
  const effectiveEventId = eventId || `sha256:${payloadHash}`;

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          currency?: string;
          status?: string;
          method?: string;
          error_description?: string;
        };
      };
      refund?: {
        entity?: {
          id?: string;
          payment_id?: string;
          amount?: number;
          status?: string;
        };
      };
    };
  };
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
      const staleBefore = new Date(Date.now() - STALE_PROCESSING_MS);
      const reclaimed = await WebhookEventModel.findOneAndUpdate(
        {
          eventId: effectiveEventId,
          $or: [
            { status: "failed" },
            { status: "processing", receivedAt: { $lte: staleBefore } },
          ],
        },
        {
          $set: { status: "processing", receivedAt: new Date() },
          $unset: { errorMessage: 1 },
        },
        { new: true },
      ).lean();

      if (!reclaimed) {
        sendSuccess(res, { duplicate: true, eventId: effectiveEventId });
        return;
      }
      logger.warn({ eventId: effectiveEventId }, "Reclaimed stale or failed webhook event for retry");
    } else {
      logger.error({ err, eventId: effectiveEventId }, "Failed to persist webhook event");
      sendError(res, 500, "WEBHOOK_PERSIST_ERROR", "Could not durably record webhook event.");
      return;
    }
  }

  try {
    const entity = payload.payload?.payment?.entity;
    if (eventType === "payment.captured" || eventType === "payment.failed") {
      if (!entity?.order_id || !entity?.id) {
        await WebhookEventModel.updateOne(
          { eventId: effectiveEventId },
          { $set: { status: "failed", errorMessage: "Missing payment entity id or order_id" } },
        );
        sendError(res, 400, "INCOMPLETE_WEBHOOK_PAYLOAD", "Webhook payment entity is missing required fields.");
        return;
      }

      const order = await OrderModel.findOne({ razorpayOrderId: entity.order_id }).lean<IOrder | null>();
      if (order && canApplyPaymentEvent(order.paymentStatus, eventType)) {
        if (eventType === "payment.captured") {
          if (order.orderStatus === "CANCELLED") {
            await WebhookEventModel.updateOne(
              { eventId: effectiveEventId },
              { $set: { status: "failed", errorMessage: "Order is cancelled" } },
            );
            sendError(res, 409, "ORDER_CANCELLED", "Cannot capture payment for a cancelled order.");
            return;
          }
          if (order.razorpayPaymentId && order.razorpayPaymentId !== entity.id) {
            await WebhookEventModel.updateOne(
              { eventId: effectiveEventId },
              { $set: { status: "failed", errorMessage: "PAYMENT_ID_MISMATCH" } },
            );
            sendError(res, 409, "PAYMENT_ID_MISMATCH", "Webhook payment ID does not match order.");
            return;
          }

          const reconciliation = reconcileProviderPayment({
            internalTotalRupees: order.total,
            internalCurrency: order.currency || "INR",
            expectedRazorpayOrderId: order.razorpayOrderId ?? entity.order_id,
            providerPayment: {
              id: entity.id,
              order_id: entity.order_id,
              amount: typeof entity.amount === "number" ? entity.amount : NaN,
              currency: entity.currency ?? "",
              status: entity.status ?? "",
            },
          });

          if (!reconciliation.ok) {
            await WebhookEventModel.updateOne(
              { eventId: effectiveEventId },
              { $set: { status: "failed", errorMessage: reconciliation.reason ?? "RECONCILIATION_FAILED" } },
            );
            sendError(res, 409, reconciliation.reason ?? "RECONCILIATION_FAILED", "Provider payment reconciliation failed.");
            return;
          }
        }

        const session = await mongoose.startSession();
        try {
          await session.withTransaction(async () => {
            if (eventType === "payment.captured") {
              const updatedOrder = await OrderModel.findOneAndUpdate(
                {
                  _id: order._id,
                  paymentStatus: { $nin: ["captured", "refunded", "partially_refunded", "disputed"] },
                  orderStatus: { $ne: "CANCELLED" },
                },
                {
                  $set: {
                    paymentStatus: "captured",
                    orderStatus: "CONFIRMED",
                    razorpayPaymentId: entity.id,
                  },
                  $push: {
                    statusHistory: {
                      from: order.orderStatus,
                      to: "CONFIRMED",
                      reason: `Webhook ${eventType} (${effectiveEventId})`,
                      at: new Date(),
                    },
                  },
                },
                { new: true, session },
              ).lean<IOrder | null>();

              if (updatedOrder) {
                const capturedAmountMinor =
                  updatedOrder.totalMinor ?? Math.round(updatedOrder.total * 100);
                await PaymentModel.findOneAndUpdate(
                  { providerOrderId: entity.order_id },
                  {
                    $set: {
                      orderId: updatedOrder._id,
                      userId: updatedOrder.userId ?? "unknown",
                      provider: "razorpay",
                      providerOrderId: entity.order_id,
                      providerPaymentId: entity.id,
                      amountMinor: capturedAmountMinor,
                      currency: updatedOrder.currency || "INR",
                      status: "captured",
                      "verificationMeta.signatureVerified": true,
                      "verificationMeta.reconciledAt": new Date(),
                      ...(entity.method ? { "verificationMeta.method": entity.method } : {}),
                    },
                    $addToSet: { rawEventIds: effectiveEventId },
                  },
                  { upsert: true, new: true, session },
                );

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
                const failedAmountMinor =
                  updatedOrder.totalMinor ?? Math.round(updatedOrder.total * 100);
                await PaymentModel.findOneAndUpdate(
                  { providerOrderId: entity.order_id },
                  {
                    $set: {
                      orderId: updatedOrder._id,
                      userId: updatedOrder.userId ?? "unknown",
                      provider: "razorpay",
                      providerOrderId: entity.order_id,
                      providerPaymentId: entity.id,
                      amountMinor: failedAmountMinor,
                      currency: updatedOrder.currency || "INR",
                      status: "failed",
                      ...(entity.error_description
                        ? { failureReason: entity.error_description.slice(0, 500) }
                        : {}),
                    },
                    $addToSet: { rawEventIds: effectiveEventId },
                  },
                  { upsert: true, new: true, session },
                );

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

        if (eventType === "payment.captured") {
          await enqueueNotification({
            userId: order.userId ?? "unknown",
            type: "order_confirmed",
            template: "order_confirmed",
            dedupeKey: `order_confirmed:${String(order._id)}`,
            payload: { orderId: String(order._id), orderNumber: order.orderNumber },
          });
        } else if (eventType === "payment.failed") {
          await enqueueNotification({
            userId: order.userId ?? "unknown",
            type: "payment_failed",
            template: "payment_failed",
            dedupeKey: `payment_failed:${String(order._id)}:${effectiveEventId}`,
            payload: { orderId: String(order._id), orderNumber: order.orderNumber },
          });
        }
      }
    } else if (eventType === "refund.processed" || eventType === "refund.failed") {
      const refundEntity = payload.payload?.refund?.entity;
      if (!refundEntity?.id || !refundEntity?.payment_id) {
        await WebhookEventModel.updateOne(
          { eventId: effectiveEventId },
          { $set: { status: "failed", errorMessage: "Missing refund entity id or payment_id" } },
        );
        sendError(res, 400, "INCOMPLETE_WEBHOOK_PAYLOAD", "Webhook refund entity is missing required fields.");
        return;
      }

      const payment = await PaymentModel.findOne({
        providerPaymentId: refundEntity.payment_id,
      }).lean<IPayment | null>();

      if (payment && canApplyPaymentEvent(payment.status, eventType)) {
        const targetStatus = eventType === "refund.processed" ? "processed" : "failed";
        const updatedRefund = await RefundModel.findOneAndUpdate(
          {
            providerRefundId: refundEntity.id,
            status: { $ne: "processed" },
          },
          {
            $set: {
              status: targetStatus,
              ...(targetStatus === "processed" ? { processedAt: new Date() } : {}),
            },
          },
          { new: true },
        );

        if (updatedRefund) {
          const activeRefunds = await RefundModel.find({
            paymentId: payment._id,
            status: { $in: ["pending", "initiated", "processed"] },
          })
            .select("amountMinor")
            .lean<Array<{ amountMinor: number }>>();
          const totalRefunded = activeRefunds.reduce((sum, r) => sum + r.amountMinor, 0);
          const nextPaymentStatus =
            totalRefunded >= payment.amountMinor
              ? "refunded"
              : totalRefunded > 0
                ? "partially_refunded"
                : "captured";

          await Promise.all([
            PaymentModel.updateOne(
              { _id: payment._id },
              {
                $set: { status: nextPaymentStatus },
                $addToSet: { rawEventIds: effectiveEventId },
              },
            ),
            OrderModel.updateOne(
              { _id: payment.orderId },
              { $set: { paymentStatus: nextPaymentStatus } },
            ),
          ]);

          if (eventType === "refund.processed") {
            await enqueueNotification({
              userId: payment.userId,
              type: "refund_processed",
              template: "refund_processed",
              dedupeKey: `refund_processed:${String(updatedRefund._id)}`,
              payload: {
                orderId: String(payment.orderId),
                refundId: String(updatedRefund._id),
                amountMinor: updatedRefund.amountMinor,
              },
            });
          }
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
