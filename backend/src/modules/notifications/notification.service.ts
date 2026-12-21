import { logger } from "../../config/logger.js";
import {
  NotificationModel,
  type NotificationChannel,
  type NotificationType,
} from "./notification.model.js";

export interface EnqueueNotificationInput {
  userId: string;
  channel?: NotificationChannel;
  type: NotificationType;
  template: string;
  payload?: Record<string, unknown>;
  dedupeKey: string;
}

/**
 * Safely enqueues an async notification after commit.
 * Swallows duplicate `dedupeKey` errors (11000) and logs unexpected errors so notification
 * failures never reverse order or payment success (SRS v3.0 §12).
 */
export async function enqueueNotification(
  input: EnqueueNotificationInput,
): Promise<{ queued: boolean; duplicate?: boolean }> {
  try {
    await NotificationModel.create({
      userId: input.userId,
      channel: input.channel ?? "email",
      type: input.type,
      template: input.template,
      payload: input.payload ?? {},
      dedupeKey: input.dedupeKey,
      status: "pending",
      attempts: 0,
      nextRetryAt: new Date(),
    });
    return { queued: true };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return { queued: false, duplicate: true };
    }
    logger.error(
      { err, type: input.type, dedupeKey: input.dedupeKey },
      "Failed to enqueue notification (non-fatal)",
    );
    return { queued: false };
  }
}
