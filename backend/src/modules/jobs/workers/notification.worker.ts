import crypto from "node:crypto";
import { logger } from "../../../config/logger.js";
import { NotificationModel, type INotification } from "../../notifications/notification.model.js";
import { runTrackedJob } from "../jobRunner.js";

const DEFAULT_BATCH_SIZE = 50;
const MAX_ATTEMPTS = 3;

export interface NotificationProviderAdapter {
  readonly providerName: string;
  send(notification: INotification): Promise<{ providerRef: string }>;
}

/**
 * Safe log-based stub provider until a production provider is chosen (BD-011).
 */
export class LogStubNotificationProvider implements NotificationProviderAdapter {
  readonly providerName = "log_stub";

  async send(notification: INotification): Promise<{ providerRef: string }> {
    const providerRef = `stub-${crypto.randomBytes(4).toString("hex")}`;
    logger.info(
      {
        notificationId: String(notification._id),
        channel: notification.channel,
        type: notification.type,
        template: notification.template,
        providerRef,
      },
      "Notification dispatched via log stub provider",
    );
    return { providerRef };
  }
}

export const defaultNotificationProvider: NotificationProviderAdapter =
  new LogStubNotificationProvider();

export interface NotificationBatchResult {
  processedCount: number;
  sentCount: number;
  failedCount: number;
}

export async function runNotificationBatch(
  batchSize = DEFAULT_BATCH_SIZE,
  provider: NotificationProviderAdapter = defaultNotificationProvider,
): Promise<NotificationBatchResult> {
  const now = new Date();
  const dueNotifications = await NotificationModel.find({
    $or: [
      { status: "pending", nextRetryAt: { $lte: now } },
      { status: "failed", attempts: { $lt: MAX_ATTEMPTS }, nextRetryAt: { $lte: now } },
    ],
  })
    .sort({ nextRetryAt: 1 })
    .limit(batchSize)
    .lean<INotification[]>();

  let processedCount = 0;
  let sentCount = 0;
  let failedCount = 0;

  for (const notification of dueNotifications) {
    processedCount += 1;
    const nextAttempt = (notification.attempts ?? 0) + 1;

    try {
      const { providerRef } = await provider.send(notification);
      await NotificationModel.updateOne(
        { _id: notification._id },
        {
          $set: { status: "sent", providerRef, attempts: nextAttempt },
          $unset: { lastError: 1 },
        },
      );
      sentCount += 1;
    } catch (err) {
      failedCount += 1;
      const backoffMinutes = Math.pow(2, nextAttempt);
      const nextRetryAt = new Date(Date.now() + backoffMinutes * 60 * 1000);
      const lastError = (err instanceof Error ? err.message : String(err)).slice(0, 500);

      await NotificationModel.updateOne(
        { _id: notification._id },
        {
          $set: {
            status: "failed",
            attempts: nextAttempt,
            nextRetryAt,
            lastError,
          },
        },
      );

      logger.warn(
        { err, notificationId: String(notification._id), attempt: nextAttempt },
        "Notification delivery failed",
      );
    }
  }

  return { processedCount, sentCount, failedCount };
}

export async function runNotificationWorker(
  batchSize = DEFAULT_BATCH_SIZE,
  provider: NotificationProviderAdapter = defaultNotificationProvider,
) {
  return runTrackedJob("notifications", async () => {
    const result = await runNotificationBatch(batchSize, provider);
    return {
      processedCount: result.processedCount,
      failedCount: result.failedCount,
      resourceRef: `sent:${result.sentCount}`,
    };
  });
}
