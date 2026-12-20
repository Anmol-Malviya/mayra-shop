import crypto from "node:crypto";
import mongoose, { Schema, type Document } from "mongoose";

export interface IIdempotencyRecord extends Document {
  userId: string;
  key: string;
  requestHash: string;
  orderId?: mongoose.Types.ObjectId;
  status: "pending" | "completed" | "failed";
  createdAt: Date;
  updatedAt: Date;
}

const idempotencySchema = new Schema<IIdempotencyRecord>(
  {
    userId: { type: String, required: true, index: true },
    key: { type: String, required: true },
    requestHash: { type: String, required: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
  },
  { timestamps: true },
);

idempotencySchema.index({ userId: 1, key: 1 }, { unique: true });

export const IdempotencyRecordModel =
  mongoose.models.IdempotencyRecord ||
  mongoose.model<IIdempotencyRecord>("IdempotencyRecord", idempotencySchema);

export function hashOrderPayload(payload: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function resolveOrderVariant<T extends { sku: string; isActive: boolean }>(
  variants: T[] | undefined,
  requestedSku: string,
): { ok: true; variant: T | null } | { ok: false; code: string; message: string } {
  if (!variants || variants.length === 0) {
    return { ok: true, variant: null };
  }
  const match = variants.find((v) => v.sku === requestedSku);
  if (!match) {
    return { ok: false, code: "VARIANT_NOT_FOUND", message: `Variant SKU '${requestedSku}' not found.` };
  }
  if (!match.isActive) {
    return { ok: false, code: "VARIANT_INACTIVE", message: `Variant SKU '${requestedSku}' is inactive.` };
  }
  return { ok: true, variant: match };
}
