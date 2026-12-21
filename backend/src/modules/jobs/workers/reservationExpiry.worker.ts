import mongoose from "mongoose";
import { logger } from "../../../config/logger.js";
import { InventoryReservationModel } from "../../inventory/reservation.model.js";
import { expireReservationOnce } from "../../inventory/reservation.service.js";
import { OrderModel } from "../../orders/order.model.js";
import { releaseCouponRedemptionForOrder } from "../../coupons/couponRedemption.model.js";
import { runTrackedJob } from "../jobRunner.js";

const WORKER_ACTOR = "reservation_expiry_worker";
const DEFAULT_BATCH_SIZE = 50;

export interface ReservationExpiryBatchResult {
  processedCount: number;
  expiredCount: number;
  cancelledOrdersCount: number;
  failedCount: number;
}

/**
 * Finds expired ACTIVE inventory reservations in bounded batches, releases stock via
 * expireReservationOnce(), and safely cancels linked unpaid PENDING_PAYMENT orders only
 * when all of their reservations are expired/released and payment is not captured.
 */
export async function runReservationExpiryBatch(
  batchSize = DEFAULT_BATCH_SIZE,
): Promise<ReservationExpiryBatchResult> {
  const now = new Date();
  const expiredReservations = await InventoryReservationModel.find({
    status: "ACTIVE",
    expiresAt: { $lte: now },
  })
    .sort({ expiresAt: 1 })
    .limit(batchSize)
    .lean();

  let processedCount = 0;
  let expiredCount = 0;
  let failedCount = 0;
  let cancelledOrdersCount = 0;
  const affectedOrderIds = new Set<string>();

  for (const reservation of expiredReservations) {
    processedCount += 1;
    try {
      const didExpire = await expireReservationOnce(
        String(reservation._id),
        undefined,
        WORKER_ACTOR,
      );
      if (didExpire) {
        expiredCount += 1;
        if (reservation.orderId) {
          affectedOrderIds.add(String(reservation.orderId));
        }
      }
    } catch (err) {
      failedCount += 1;
      logger.error(
        { err, reservationId: String(reservation._id) },
        "Failed to expire inventory reservation",
      );
    }
  }

  for (const orderId of affectedOrderIds) {
    try {
      const objectId = new mongoose.Types.ObjectId(orderId);
      const remainingActiveOrConfirmed = await InventoryReservationModel.countDocuments({
        orderId: objectId,
        status: { $in: ["ACTIVE", "CONFIRMED"] },
      });

      if (remainingActiveOrConfirmed > 0) {
        continue;
      }

      const cancelledOrder = await OrderModel.findOneAndUpdate(
        {
          _id: objectId,
          orderStatus: "PENDING_PAYMENT",
          paymentStatus: { $nin: ["captured", "partially_refunded", "refunded", "disputed"] },
        },
        {
          $set: { orderStatus: "CANCELLED" },
          $push: {
            statusHistory: {
              from: "PENDING_PAYMENT",
              to: "CANCELLED",
              actorId: WORKER_ACTOR,
              reason: "All inventory reservations expired before payment confirmation",
              at: new Date(),
            },
          },
        },
        { new: true },
      );

      if (cancelledOrder) {
        cancelledOrdersCount += 1;
        await releaseCouponRedemptionForOrder(objectId);
      }
    } catch (err) {
      failedCount += 1;
      logger.error(
        { err, orderId },
        "Failed to cancel unpaid order after reservation expiry",
      );
    }
  }

  return { processedCount, expiredCount, cancelledOrdersCount, failedCount };
}

/**
 * Executes a tracked reservation expiry sweep recorded in `scheduledJobRuns`.
 */
export async function runReservationExpiryWorker(batchSize = DEFAULT_BATCH_SIZE) {
  return runTrackedJob("reservation_expiry", async () => {
    const result = await runReservationExpiryBatch(batchSize);
    return {
      processedCount: result.processedCount,
      failedCount: result.failedCount,
      resourceRef: `expired:${result.expiredCount},cancelled:${result.cancelledOrdersCount}`,
    };
  });
}
