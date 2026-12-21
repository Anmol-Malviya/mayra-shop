import mongoose, { Schema, type Document } from "mongoose";
import type { OrderStatus, PaymentStatus } from "../../utils/stateMachines.js";

export interface IOrderItem {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  name: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  unitPriceMinor?: number;
  taxRate: number;
}

export interface IOrderAddressSnapshot {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface IOrder extends Document {
  orderNumber: string;
  userId?: string;
  guestEmail?: string;
  items: IOrderItem[];
  shippingAddress: IOrderAddressSnapshot;
  subtotal: number;
  subtotalMinor?: number;
  discount: number;
  discountMinor?: number;
  taxAmount: number;
  taxAmountMinor?: number;
  shippingCost: number;
  shippingCostMinor?: number;
  total: number;
  totalMinor?: number;
  currency: string;
  couponCode?: string;
  paymentMethod: "razorpay" | "cod";
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  statusHistory: Array<{
    from: string;
    to: string;
    actorId?: string;
    reason?: string;
    at: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: String, index: true, sparse: true },
    guestEmail: { type: String, lowercase: true, trim: true },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        variantSku: { type: String, required: true },
        name: { type: String, required: true },
        size: { type: String, default: "" },
        color: { type: String, default: "" },
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
        unitPriceMinor: {
          type: Number,
          min: 0,
          validate: { validator: Number.isInteger, message: "unitPriceMinor must be an integer (paise)" },
        },
        taxRate: { type: Number, required: true, min: 0 },
      },
    ],
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      country: { type: String, default: "IN" },
    },
    subtotal: { type: Number, required: true, min: 0 },
    subtotalMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "subtotalMinor must be an integer (paise)" },
    },
    discount: { type: Number, default: 0, min: 0 },
    discountMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "discountMinor must be an integer (paise)" },
    },
    taxAmount: { type: Number, default: 0, min: 0 },
    taxAmountMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "taxAmountMinor must be an integer (paise)" },
    },
    shippingCost: { type: Number, default: 0, min: 0 },
    shippingCostMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "shippingCostMinor must be an integer (paise)" },
    },
    total: { type: Number, required: true, min: 0 },
    totalMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "totalMinor must be an integer (paise)" },
    },
    currency: { type: String, default: "INR" },
    couponCode: { type: String },
    paymentMethod: { type: String, enum: ["razorpay", "cod"], default: "razorpay" },
    orderStatus: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "CONFIRMED",
        "PROCESSING",
        "READY_TO_SHIP",
        "SHIPPED",
        "DELIVERED",
        "CANCELLATION_REQUESTED",
        "CANCELLED",
        "RETURN_REQUESTED",
        "RETURN_APPROVED",
        "RETURNED",
        "COMPLETED",
        "PAYMENT_REVIEW",
      ],
      default: "PENDING_PAYMENT",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "authorized", "captured", "failed", "partially_refunded", "refunded", "disputed"],
      default: "pending",
      index: true,
    },
    razorpayOrderId: { type: String, index: true, sparse: true },
    razorpayPaymentId: { type: String, index: true, sparse: true },
    statusHistory: [
      {
        from: { type: String, required: true },
        to: { type: String, required: true },
        actorId: { type: String },
        reason: { type: String },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

export const OrderModel = mongoose.models.Order || mongoose.model<IOrder>("Order", orderSchema);
