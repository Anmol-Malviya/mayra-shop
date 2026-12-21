import mongoose, { Schema, type Document } from "mongoose";

export interface ICoupon extends Document {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  discountValueMinor?: number;
  minOrderValue: number;
  minOrderValueMinor?: number;
  maxDiscount?: number;
  maxDiscountMinor?: number;
  currency: string;
  validFrom?: Date;
  validUntil?: Date;
  usageLimit?: number;
  perUserLimit?: number;
  usedCount: number;
  applicableCategoryIds?: string[];
  applicableProductIds?: string[];
  stackable: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountType: { type: String, enum: ["percentage", "fixed"], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    discountValueMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "discountValueMinor must be an integer (paise)" },
    },
    minOrderValue: { type: Number, default: 0, min: 0 },
    minOrderValueMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "minOrderValueMinor must be an integer (paise)" },
    },
    maxDiscount: { type: Number, min: 0 },
    maxDiscountMinor: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: "maxDiscountMinor must be an integer (paise)" },
    },
    currency: { type: String, default: "INR", uppercase: true },
    validFrom: { type: Date },
    validUntil: { type: Date },
    usageLimit: { type: Number, min: 1 },
    perUserLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    applicableCategoryIds: [{ type: String, trim: true }],
    applicableProductIds: [{ type: String, trim: true }],
    stackable: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const CouponModel: mongoose.Model<ICoupon> =
  (mongoose.models.Coupon as mongoose.Model<ICoupon>) ||
  mongoose.model<ICoupon>("Coupon", couponSchema);
