import mongoose, { Schema, type Document } from "mongoose";

export interface IWebhookEvent extends Document {
  eventId: string;
  provider: "razorpay" | "clerk";
  eventType: string;
  status: "received" | "processing" | "processed" | "failed" | "retryable" | "dead_letter";
  payloadHash: string;
  attempts: number;
  leaseExpiresAt?: Date;
  errorMessage?: string;
  receivedAt: Date;
  processedAt?: Date;
}

const webhookEventSchema = new Schema<IWebhookEvent>(
  {
    eventId: { type: String, required: true, index: true },
    provider: { type: String, enum: ["razorpay", "clerk"], required: true, default: "razorpay" },
    eventType: { type: String, required: true },
    status: {
      type: String,
      enum: ["received", "processing", "processed", "failed", "retryable", "dead_letter"],
      default: "processing",
      index: true,
    },
    payloadHash: { type: String, required: true },
    attempts: { type: Number, default: 1, min: 1 },
    leaseExpiresAt: { type: Date },
    errorMessage: { type: String },
    receivedAt: { type: Date, default: Date.now },
    processedAt: { type: Date },
  },
  { timestamps: true },
);

webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

export const WebhookEventModel =
  mongoose.models.WebhookEvent || mongoose.model<IWebhookEvent>("WebhookEvent", webhookEventSchema);
