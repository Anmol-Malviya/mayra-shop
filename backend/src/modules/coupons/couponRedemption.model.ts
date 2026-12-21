import mongoose, { Schema, type Document } from "mongoose";
import { CouponModel } from "./coupon.model.js";

export type CouponRedemptionStatus = "redeemed" | "released";

export interface ICouponRedemption extends Document {
  couponId: mongoose.Types.ObjectId;
  code: string;
  userId: string;
  orderId: mongoose.Types.ObjectId;
  discountAmountMinor: number;
  status: CouponRedemptionStatus;
  redeemedAt: Date;
  releasedAt?: Date;
}

const couponRedemptionSchema = new Schema<ICouponRedemption>(
  {
    couponId: { type: Schema.Types.ObjectId, ref: "Coupon", required: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    userId: { type: String, required: true, trim: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    discountAmountMinor: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "discountAmountMinor must be an integer (paise)" },
    },
    status: {
      type: String,
      enum: ["redeemed", "released"],
      default: "redeemed",
    },
    redeemedAt: { type: Date, default: Date.now },
    releasedAt: { type: Date },
  },
  { timestamps: false },
);

couponRedemptionSchema.index({ couponId: 1, orderId: 1 }, { unique: true });
couponRedemptionSchema.index({ couponId: 1, userId: 1 });

export const CouponRedemptionModel: mongoose.Model<ICouponRedemption> =
  (mongoose.models.CouponRedemption as mongoose.Model<ICouponRedemption>) ||
  mongoose.model<ICouponRedemption>("CouponRedemption", couponRedemptionSchema, "couponRedemptions");

/**
 * Idempotently releases a coupon redemption for an order and decrements usedCount
 * (guarded by usedCount > 0) within the provided MongoDB transaction session.
 */
export async function releaseCouponRedemptionForOrder(
  orderId: mongoose.Types.ObjectId | string,
  session?: mongoose.ClientSession,
): Promise<boolean> {
  const released = await CouponRedemptionModel.findOneAndUpdate(
    { orderId, status: "redeemed" },
    { $set: { status: "released", releasedAt: new Date() } },
    { new: true, session },
  );
  if (!released) return false;

  await CouponModel.updateOne(
    { _id: released.couponId, usedCount: { $gt: 0 } },
    { $inc: { usedCount: -1 } },
    { session },
  );
  return true;
}
