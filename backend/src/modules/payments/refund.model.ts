import mongoose, { Schema, type Document } from "mongoose";

export type RefundStatus =
  | "pending"
  | "initiated"
  | "processed"
  | "failed"
  | "reconciliation_required";

export interface IRefund extends Document {
  orderId: mongoose.Types.ObjectId;
  paymentId: mongoose.Types.ObjectId;
  userId: string;
  returnRequestId?: mongoose.Types.ObjectId;
  amountMinor: number;
  currency: string;
  reason: string;
  status: RefundStatus;
  providerRefundId?: string;
  idempotencyKey: string;
  initiatedBy: string;
  processedAt?: Date;
  failureMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const refundSchema = new Schema<IRefund>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", required: true },
    userId: { type: String, required: true, trim: true },
    returnRequestId: { type: Schema.Types.ObjectId, ref: "ReturnRequest" },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: "amountMinor must be a positive integer (paise)" },
    },
    currency: { type: String, default: "INR", uppercase: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "initiated", "processed", "failed", "reconciliation_required"],
      default: "pending",
      required: true,
    },
    providerRefundId: { type: String, trim: true, unique: true, sparse: true },
    idempotencyKey: { type: String, required: true, unique: true, trim: true },
    initiatedBy: { type: String, required: true, trim: true },
    processedAt: { type: Date },
    failureMessage: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

refundSchema.index({ orderId: 1, status: 1 });
refundSchema.index({ paymentId: 1 });

export const RefundModel: mongoose.Model<IRefund> =
  (mongoose.models.Refund as mongoose.Model<IRefund>) ||
  mongoose.model<IRefund>("Refund", refundSchema, "refunds");
