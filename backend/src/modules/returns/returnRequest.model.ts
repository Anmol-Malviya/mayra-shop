import mongoose, { Schema, type Document } from "mongoose";
import type { ReturnStatus } from "../../utils/stateMachines.js";

export interface IReturnRequestItem {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  quantity: number;
  unitPriceMinor: number;
  condition?: string;
  restockable?: boolean;
}

export interface IReturnRequest extends Document {
  orderId: mongoose.Types.ObjectId;
  userId: string;
  items: IReturnRequestItem[];
  reason: string;
  status: ReturnStatus;
  requestedBy: string;
  reviewedBy?: string;
  reviewNotes?: string;
  inspectionResult?: string;
  restockedAt?: Date;
  refundId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const returnRequestItemSchema = new Schema<IReturnRequestItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantSku: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceMinor: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "unitPriceMinor must be an integer (paise)" },
    },
    condition: { type: String, trim: true, maxlength: 120 },
    restockable: { type: Boolean, default: false },
  },
  { _id: false },
);

const returnRequestSchema = new Schema<IReturnRequest>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    userId: { type: String, required: true, trim: true },
    items: { type: [returnRequestItemSchema], required: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["requested", "approved", "rejected", "pickup_scheduled", "received", "inspected", "completed"],
      default: "requested",
      required: true,
    },
    requestedBy: { type: String, required: true, trim: true },
    reviewedBy: { type: String, trim: true },
    reviewNotes: { type: String, trim: true, maxlength: 500 },
    inspectionResult: { type: String, trim: true, maxlength: 500 },
    restockedAt: { type: Date },
    refundId: { type: Schema.Types.ObjectId, ref: "Refund" },
  },
  { timestamps: true },
);

returnRequestSchema.index({ userId: 1, status: 1, createdAt: -1 });
returnRequestSchema.index({ orderId: 1 });

export const ReturnRequestModel: mongoose.Model<IReturnRequest> =
  (mongoose.models.ReturnRequest as mongoose.Model<IReturnRequest>) ||
  mongoose.model<IReturnRequest>("ReturnRequest", returnRequestSchema, "returnRequests");
