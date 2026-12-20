import mongoose, { Schema, type Document } from "mongoose";

export type InventoryMovementType =
  | "reserve"
  | "release"
  | "confirm"
  | "expire"
  | "manual_adjust"
  | "return_restock";

export interface IInventoryLedgerEntry extends Document {
  productId: mongoose.Types.ObjectId;
  variantSku?: string;
  movementType: InventoryMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  previousReserved: number;
  newReserved: number;
  reservationId?: mongoose.Types.ObjectId;
  orderId?: mongoose.Types.ObjectId;
  referenceId?: string;
  idempotencyKey?: string;
  actorId?: string;
  reason: string;
  createdAt: Date;
}

const inventoryLedgerSchema = new Schema<IInventoryLedgerEntry>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    variantSku: { type: String, trim: true, index: true },
    movementType: {
      type: String,
      enum: ["reserve", "release", "confirm", "expire", "manual_adjust", "return_restock"],
      required: true,
      index: true,
    },
    quantityDelta: { type: Number, required: true },
    previousStock: { type: Number, required: true, min: 0 },
    newStock: { type: Number, required: true, min: 0 },
    previousReserved: { type: Number, required: true, min: 0 },
    newReserved: { type: Number, required: true, min: 0 },
    reservationId: { type: Schema.Types.ObjectId, ref: "InventoryReservation" },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    referenceId: { type: String, trim: true, index: true },
    idempotencyKey: { type: String, trim: true },
    actorId: { type: String },
    reason: { type: String, required: true, maxlength: 300 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

inventoryLedgerSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } },
);

export const InventoryLedgerModel =
  mongoose.models.InventoryLedger ||
  mongoose.model<IInventoryLedgerEntry>("InventoryLedger", inventoryLedgerSchema);
