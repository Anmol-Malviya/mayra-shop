import mongoose from "mongoose";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { InventoryReservationModel, type IInventoryReservation } from "./reservation.model.js";
import { InventoryLedgerModel, type InventoryMovementType } from "./inventoryLedger.model.js";
import { releaseCouponRedemptionForOrder } from "../coupons/couponRedemption.model.js";
import { ApiError } from "../../utils/ApiError.js";

export function assertInventoryInvariant(stock: number, reservedQuantity: number): boolean {
  return stock >= 0 && reservedQuantity >= 0 && reservedQuantity <= stock;
}

async function withTransactionSession<T>(
  externalSession: mongoose.ClientSession | undefined,
  fn: (session: mongoose.ClientSession) => Promise<T>,
): Promise<T> {
  if (externalSession) {
    return fn(externalSession);
  }
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

async function recordLedgerEntry(params: {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  movementType: InventoryMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  previousReserved: number;
  newReserved: number;
  reservationId?: mongoose.Types.ObjectId;
  orderId?: mongoose.Types.ObjectId;
  referenceId: string;
  idempotencyKey: string;
  actorId?: string;
  reason: string;
  session: mongoose.ClientSession;
}): Promise<void> {
  await InventoryLedgerModel.create(
    [
      {
        productId: params.productId,
        variantSku: params.variantSku,
        movementType: params.movementType,
        quantityDelta: params.quantityDelta,
        previousStock: params.previousStock,
        newStock: params.newStock,
        previousReserved: params.previousReserved,
        newReserved: params.newReserved,
        reservationId: params.reservationId,
        orderId: params.orderId,
        referenceId: params.referenceId,
        idempotencyKey: params.idempotencyKey,
        actorId: params.actorId ?? "system",
        reason: params.reason,
      },
    ],
    { session: params.session },
  );
}

export async function reserveStockAtomically(params: {
  productId: string;
  variantSku: string;
  quantity: number;
  idempotencyKey: string;
  ttlMinutes?: number;
  orderId?: string;
  actorId?: string;
  session?: mongoose.ClientSession;
}): Promise<IInventoryReservation> {
  if (!Number.isInteger(params.quantity) || params.quantity <= 0) {
    throw new ApiError(400, "INVALID_QUANTITY", "Reservation quantity must be a positive integer.");
  }

  return withTransactionSession(params.session, async (session) => {
    const existing = await InventoryReservationModel.findOne({
      idempotencyKey: params.idempotencyKey,
    })
      .session(session)
      .lean<IInventoryReservation | null>();
    if (existing) {
      const sameProduct = String(existing.productId) === params.productId;
      const sameSku = existing.variantSku === params.variantSku;
      const sameQty = existing.quantity === params.quantity;
      const sameOrder =
        params.orderId === undefined || String(existing.orderId ?? "") === params.orderId;
      if (!sameProduct || !sameSku || !sameQty || !sameOrder) {
        throw new ApiError(
          409,
          "IDEMPOTENCY_KEY_MISMATCH",
          "Idempotency key was already used with different reservation parameters.",
        );
      }
      return existing;
    }

    const product = await ProductModel.findOne({
      _id: params.productId,
      status: "published",
    })
      .session(session)
      .lean<IProduct | null>();

    if (!product) {
      throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product is unavailable.");
    }

    const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
    let previousStock: number;
    let previousReserved: number;

    if (hasVariants) {
      const variant = product.variants.find((v) => v.sku === params.variantSku);
      if (!variant) {
        throw new ApiError(404, "VARIANT_NOT_FOUND", `Variant SKU '${params.variantSku}' not found.`);
      }
      if (!variant.isActive) {
        throw new ApiError(409, "VARIANT_INACTIVE", `Variant SKU '${params.variantSku}' is inactive.`);
      }

      previousStock = variant.stock;
      previousReserved = variant.reservedQuantity;

      if (variant.stock - variant.reservedQuantity < params.quantity) {
        throw new ApiError(409, "INSUFFICIENT_STOCK", "Requested variant quantity is no longer available.");
      }

      const updateResult = await ProductModel.updateOne(
        {
          _id: params.productId,
          status: "published",
          variants: {
            $elemMatch: {
              sku: params.variantSku,
              isActive: true,
              reservedQuantity: variant.reservedQuantity,
              stock: { $gte: variant.reservedQuantity + params.quantity },
            },
          },
        },
        { $inc: { "variants.$.reservedQuantity": params.quantity } },
        { session },
      );

      if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
        throw new ApiError(409, "INSUFFICIENT_STOCK", "Requested variant quantity is no longer available.");
      }
    } else {
      previousStock = product.stock;
      previousReserved = product.reservedQuantity;

      const updateResult = await ProductModel.updateOne(
        {
          _id: params.productId,
          status: "published",
          $expr: { $gte: [{ $subtract: ["$stock", "$reservedQuantity"] }, params.quantity] },
        },
        { $inc: { reservedQuantity: params.quantity } },
        { session },
      );

      if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
        throw new ApiError(409, "INSUFFICIENT_STOCK", "Requested quantity is no longer available.");
      }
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
      { session },
    );

    await recordLedgerEntry({
      productId: reservation.productId,
      variantSku: reservation.variantSku,
      movementType: "reserve",
      quantityDelta: params.quantity,
      previousStock,
      newStock: previousStock,
      previousReserved,
      newReserved: previousReserved + params.quantity,
      reservationId: reservation._id as mongoose.Types.ObjectId,
      orderId: reservation.orderId,
      referenceId: String(reservation._id),
      idempotencyKey: `reserve:${String(reservation._id)}`,
      actorId: params.actorId,
      reason: `Reserved ${params.quantity} unit(s) for ${params.variantSku}`,
      session,
    });

    return reservation;
  });
}

export async function releaseReservationOnce(
  reservationId: string,
  reason: "RELEASED" | "EXPIRED" = "RELEASED",
  session?: mongoose.ClientSession,
  actorId?: string,
): Promise<boolean> {
  return withTransactionSession(session, async (txSession) => {
    const reservation = await InventoryReservationModel.findOneAndUpdate(
      { _id: reservationId, status: "ACTIVE" },
      { $set: { status: reason } },
      { new: true, session: txSession },
    );
    if (!reservation) return false;

    const product = await ProductModel.findById(reservation.productId)
      .session(txSession)
      .lean<IProduct | null>();
    if (!product) {
      throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found during reservation release.");
    }

    const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
    let previousStock: number;
    let previousReserved: number;

    if (hasVariants) {
      const variant = product.variants.find((v) => v.sku === reservation.variantSku);
      if (!variant) {
        throw new ApiError(404, "VARIANT_NOT_FOUND", `Variant SKU '${reservation.variantSku}' not found during release.`);
      }
      previousStock = variant.stock;
      previousReserved = variant.reservedQuantity;

      const updateResult = await ProductModel.updateOne(
        {
          _id: reservation.productId,
          variants: {
            $elemMatch: {
              sku: reservation.variantSku,
              reservedQuantity: { $gte: reservation.quantity },
            },
          },
        },
        { $inc: { "variants.$.reservedQuantity": -reservation.quantity } },
        { session: txSession },
      );

      if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
        throw new ApiError(409, "INVARIANT_VIOLATION", "Could not release variant reservation without going negative.");
      }
    } else {
      previousStock = product.stock;
      previousReserved = product.reservedQuantity;

      const updateResult = await ProductModel.updateOne(
        { _id: reservation.productId, reservedQuantity: { $gte: reservation.quantity } },
        { $inc: { reservedQuantity: -reservation.quantity } },
        { session: txSession },
      );

      if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
        throw new ApiError(409, "INVARIANT_VIOLATION", "Could not release product reservation without going negative.");
      }
    }

    const movementType: InventoryMovementType = reason === "EXPIRED" ? "expire" : "release";
    await recordLedgerEntry({
      productId: reservation.productId,
      variantSku: reservation.variantSku,
      movementType,
      quantityDelta: -reservation.quantity,
      previousStock,
      newStock: previousStock,
      previousReserved,
      newReserved: previousReserved - reservation.quantity,
      reservationId: reservation._id as mongoose.Types.ObjectId,
      orderId: reservation.orderId,
      referenceId: String(reservation._id),
      idempotencyKey: `${movementType}:${String(reservation._id)}`,
      actorId,
      reason: `${reason === "EXPIRED" ? "Expired" : "Released"} ${reservation.quantity} unit(s) for ${reservation.variantSku}`,
      session: txSession,
    });

    if (reason === "EXPIRED" && reservation.orderId) {
      await releaseCouponRedemptionForOrder(reservation.orderId, txSession);
    }

    return true;
  });
}

export async function expireReservationOnce(
  reservationId: string,
  session?: mongoose.ClientSession,
  actorId?: string,
): Promise<boolean> {
  return releaseReservationOnce(reservationId, "EXPIRED", session, actorId);
}

export async function confirmReservationOnce(
  reservationId: string,
  session?: mongoose.ClientSession,
  actorId?: string,
): Promise<boolean> {
  return withTransactionSession(session, async (txSession) => {
    const reservation = await InventoryReservationModel.findOneAndUpdate(
      { _id: reservationId, status: "ACTIVE" },
      { $set: { status: "CONFIRMED" } },
      { new: true, session: txSession },
    );
    if (!reservation) return false;

    const product = await ProductModel.findById(reservation.productId)
      .session(txSession)
      .lean<IProduct | null>();
    if (!product) {
      throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found during reservation confirmation.");
    }

    const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
    let previousStock: number;
    let previousReserved: number;

    if (hasVariants) {
      const variant = product.variants.find((v) => v.sku === reservation.variantSku);
      if (!variant) {
        throw new ApiError(404, "VARIANT_NOT_FOUND", `Variant SKU '${reservation.variantSku}' not found during confirmation.`);
      }
      previousStock = variant.stock;
      previousReserved = variant.reservedQuantity;

      const updateResult = await ProductModel.updateOne(
        {
          _id: reservation.productId,
          variants: {
            $elemMatch: {
              sku: reservation.variantSku,
              stock: { $gte: reservation.quantity },
              reservedQuantity: { $gte: reservation.quantity },
            },
          },
        },
        {
          $inc: {
            "variants.$.stock": -reservation.quantity,
            "variants.$.reservedQuantity": -reservation.quantity,
          },
        },
        { session: txSession },
      );

      if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
        throw new ApiError(409, "INVARIANT_VIOLATION", "Could not confirm variant reservation without going negative.");
      }
    } else {
      previousStock = product.stock;
      previousReserved = product.reservedQuantity;

      const updateResult = await ProductModel.updateOne(
        {
          _id: reservation.productId,
          stock: { $gte: reservation.quantity },
          reservedQuantity: { $gte: reservation.quantity },
        },
        { $inc: { stock: -reservation.quantity, reservedQuantity: -reservation.quantity } },
        { session: txSession },
      );

      if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
        throw new ApiError(409, "INVARIANT_VIOLATION", "Could not confirm product reservation without going negative.");
      }
    }

    await recordLedgerEntry({
      productId: reservation.productId,
      variantSku: reservation.variantSku,
      movementType: "confirm",
      quantityDelta: -reservation.quantity,
      previousStock,
      newStock: previousStock - reservation.quantity,
      previousReserved,
      newReserved: previousReserved - reservation.quantity,
      reservationId: reservation._id as mongoose.Types.ObjectId,
      orderId: reservation.orderId,
      referenceId: String(reservation._id),
      idempotencyKey: `confirm:${String(reservation._id)}`,
      actorId,
      reason: `Confirmed and deducted ${reservation.quantity} unit(s) for ${reservation.variantSku}`,
      session: txSession,
    });

    return true;
  });
}
