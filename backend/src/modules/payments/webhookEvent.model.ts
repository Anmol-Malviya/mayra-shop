import mongoose, { Schema, type Document } from "mongoose";

export interface IWebhookEvent extends Document {
  eventId: string;
  provider: "razorpay" | "clerk";
  eventType: string;
  status: "processing" | "processed" | "failed";
  payloadHash: string;
  errorMessage?: string;
  receivedAt: Date;
  processedAt?: Date;
}

const webhookEventSchema = new Schema<IWebhookEvent>(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    provider: { type: String, enum: ["razorpay", "clerk"], required: true, default: "razorpay" },
    eventType: { type: String, required: true },
    status: { type: String, enum: ["processing", "processed", "failed"], default: "processing", index: true },
    payloadHash: { type: String, required: true },
    errorMessage: { type: String },
    receivedAt: { type: Date, default: Date.now },
    processedAt: { type: Date },
  },
  { timestamps: true },
);

export const WebhookEventModel =
  mongoose.models.WebhookEvent || mongoose.model<IWebhookEvent>("WebhookEvent", webhookEventSchema);
