import mongoose, { Schema, type Document } from "mongoose";

export type ReservationStatus = "ACTIVE" | "CONFIRMED" | "RELEASED" | "EXPIRED";

export interface IInventoryReservation extends Document {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  quantity: number;
  orderId?: mongoose.Types.ObjectId;
  idempotencyKey: string;
  status: ReservationStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reservationSchema = new Schema<IInventoryReservation>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    variantSku: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", index: true },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ["ACTIVE", "CONFIRMED", "RELEASED", "EXPIRED"],
      default: "ACTIVE",
      index: true,
    },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

reservationSchema.index({ status: 1, expiresAt: 1 });

export const InventoryReservationModel: mongoose.Model<IInventoryReservation> =
  (mongoose.models.InventoryReservation as mongoose.Model<IInventoryReservation>) ||
  mongoose.model<IInventoryReservation>("InventoryReservation", reservationSchema);
