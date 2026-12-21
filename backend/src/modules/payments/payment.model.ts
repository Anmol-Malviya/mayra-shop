import mongoose, { Schema, type Document } from "mongoose";
import type { PaymentStatus } from "../../utils/stateMachines.js";

export interface IPaymentVerificationMeta {
  signatureVerified?: boolean;
  reconciledAt?: Date;
  method?: string;
}

export interface IPayment extends Document {
  orderId: mongoose.Types.ObjectId;
  userId: string;
  provider: "razorpay";
  providerOrderId?: string;
  providerPaymentId?: string;
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
  verificationMeta?: IPaymentVerificationMeta;
  failureReason?: string;
  rawEventIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    userId: { type: String, required: true, trim: true },
    provider: { type: String, enum: ["razorpay"], default: "razorpay", required: true },
    providerOrderId: { type: String, trim: true, unique: true, sparse: true },
    providerPaymentId: { type: String, trim: true, unique: true, sparse: true },
    amountMinor: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "amountMinor must be an integer (paise)" },
    },
    currency: { type: String, default: "INR", uppercase: true },
    status: {
      type: String,
      enum: ["pending", "authorized", "captured", "failed", "partially_refunded", "refunded", "disputed"],
      default: "pending",
      required: true,
    },
    verificationMeta: {
      signatureVerified: { type: Boolean },
      reconciledAt: { type: Date },
      method: { type: String, trim: true },
    },
    failureReason: { type: String, trim: true, maxlength: 500 },
    rawEventIds: [{ type: String, trim: true }],
  },
  { timestamps: true },
);

paymentSchema.index({ orderId: 1, status: 1 });

export const PaymentModel: mongoose.Model<IPayment> =
  (mongoose.models.Payment as mongoose.Model<IPayment>) ||
  mongoose.model<IPayment>("Payment", paymentSchema, "payments");
