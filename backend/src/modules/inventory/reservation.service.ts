import mongoose from "mongoose";
import { ProductModel } from "../products/product.model.js";
import { InventoryReservationModel, type IInventoryReservation } from "./reservation.model.js";
import { ApiError } from "../../utils/ApiError.js";

export function assertInventoryInvariant(stock: number, reservedQuantity: number): boolean {
  return stock >= 0 && reservedQuantity >= 0 && reservedQuantity <= stock;
}

export async function reserveStockAtomically(params: {
  productId: string;
  variantSku: string;
  quantity: number;
  idempotencyKey: string;
  ttlMinutes?: number;
  orderId?: string;
  session?: mongoose.ClientSession;
}): Promise<IInventoryReservation> {
  const existing = await InventoryReservationModel.findOne({
    idempotencyKey: params.idempotencyKey,
  })
    .session(params.session ?? null)
    .lean<IInventoryReservation | null>();
  if (existing) return existing;

  const updated = await ProductModel.findOneAndUpdate(
    {
      _id: params.productId,
      status: "published",
      $expr: { $gte: [{ $subtract: ["$stock", "$reservedQuantity"] }, params.quantity] },
    },
    { $inc: { reservedQuantity: params.quantity } },
    { new: true, session: params.session },
  );

  if (!updated) {
    throw new ApiError(409, "INSUFFICIENT_STOCK", "Requested quantity is no longer available.");
  }

  const expiresAt = new Date(Date.now() + (params.ttlMinutes ?? 15) * 60 * 1000);
  const [reservation] = await InventoryReservationModel.create(
    [
      {
        productId: new mongoose.Types.ObjectId(params.productId),
        variantSku: params.variantSku,
        quantity: params.quantity,
        orderId: params.orderId ? new mongoose.Types.ObjectId(params.orderId) : undefined,
        idempotencyKey: params.idempotencyKey,
        status: "ACTIVE",
        expiresAt,
      },
    ],
    { session: params.session },
  );

  return reservation;
}

export async function releaseReservationOnce(
  reservationId: string,
  reason: "RELEASED" | "EXPIRED" = "RELEASED",
  session?: mongoose.ClientSession,
): Promise<boolean> {
  const reservation = await InventoryReservationModel.findOneAndUpdate(
    { _id: reservationId, status: "ACTIVE" },
    { $set: { status: reason } },
    { new: true, session },
  );
  if (!reservation) return false;

  await ProductModel.updateOne(
    { _id: reservation.productId, reservedQuantity: { $gte: reservation.quantity } },
    { $inc: { reservedQuantity: -reservation.quantity } },
    { session },
  );
  return true;
}

export async function confirmReservationOnce(
  reservationId: string,
  session?: mongoose.ClientSession,
): Promise<boolean> {
  const reservation = await InventoryReservationModel.findOneAndUpdate(
    { _id: reservationId, status: "ACTIVE" },
    { $set: { status: "CONFIRMED" } },
    { new: true, session },
  );
  if (!reservation) return false;

  await ProductModel.updateOne(
    {
      _id: reservation.productId,
      stock: { $gte: reservation.quantity },
      reservedQuantity: { $gte: reservation.quantity },
    },
    { $inc: { stock: -reservation.quantity, reservedQuantity: -reservation.quantity } },
    { session },
  );
  return true;
}
