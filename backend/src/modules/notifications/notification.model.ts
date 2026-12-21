import mongoose, { Schema, type Document } from "mongoose";

export type NotificationChannel = "email" | "sms" | "whatsapp";

export type NotificationType =
  | "order_confirmed"
  | "payment_failed"
  | "order_shipped"
  | "order_delivered"
  | "refund_processed"
  | "return_updated";

export type NotificationStatus = "pending" | "sent" | "failed";

export interface INotification extends Document {
  userId: string;
  channel: NotificationChannel;
  type: NotificationType;
  template: string;
  payload: Record<string, unknown>;
  dedupeKey: string;
  status: NotificationStatus;
  providerRef?: string;
  attempts: number;
  nextRetryAt: Date;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: String, required: true, trim: true },
    channel: { type: String, enum: ["email", "sms", "whatsapp"], required: true },
    type: {
      type: String,
      enum: [
        "order_confirmed",
        "payment_failed",
        "order_shipped",
        "order_delivered",
        "refund_processed",
        "return_updated",
      ],
      required: true,
    },
    template: { type: String, required: true, trim: true, maxlength: 120 },
    payload: { type: Schema.Types.Mixed, default: {} },
    dedupeKey: { type: String, required: true, unique: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "sent", "failed"],
      default: "pending",
      required: true,
    },
    providerRef: { type: String, trim: true },
    attempts: { type: Number, required: true, default: 0, min: 0 },
    nextRetryAt: { type: Date, required: true, default: Date.now },
    lastError: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

notificationSchema.index({ status: 1, nextRetryAt: 1 });

export const NotificationModel: mongoose.Model<INotification> =
  (mongoose.models.Notification as mongoose.Model<INotification>) ||
  mongoose.model<INotification>("Notification", notificationSchema, "notifications");
