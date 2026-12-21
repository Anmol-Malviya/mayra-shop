import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { InventoryLedgerModel } from "../inventory/inventoryLedger.model.js";
import { ReturnRequestModel, type IReturnRequest } from "./returnRequest.model.js";

export const returnRouter = Router();

const listReturnsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(["requested", "approved", "rejected", "pickup_scheduled", "received", "inspected", "completed"])
    .optional(),
});

returnRouter.use(requireAuth);

returnRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listReturnsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const authUser = res.locals.authUser as AuthUser;
    const { page, limit, status } = parsed.data;
    const filter: Record<string, unknown> = { userId: authUser.userId };
    if (status) filter.status = status;

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      ReturnRequestModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ReturnRequestModel.countDocuments(filter),
    ]);

    sendSuccess(res, items, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

returnRouter.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_RETURN_ID", "Invalid return request ID.");
    }
    const authUser = res.locals.authUser as AuthUser;
    const returnDoc = await ReturnRequestModel.findById(req.params.id).lean<IReturnRequest | null>();
    if (!returnDoc) {
      throw new ApiError(404, "RETURN_NOT_FOUND", "Return request not found.");
    }
    if (returnDoc.userId !== authUser.userId) {
      throw new ApiError(403, "FORBIDDEN", "You do not have access to this return request.");
    }
    sendSuccess(res, returnDoc);
  } catch (err) {
    next(err);
  }
});

/**
 * Inventory restock hook: increments stock for restockable items on an inspected/approved
 * return request and appends an idempotent `return_restock` ledger entry inside a transaction.
 */
export async function restockApprovedReturn(
  returnRequestId: string,
  actorId: string,
  externalSession?: mongoose.ClientSession,
): Promise<{ restockedItems: number }> {
  const execute = async (session: mongoose.ClientSession) => {
    const returnDoc = await ReturnRequestModel.findOneAndUpdate(
      {
        _id: returnRequestId,
        status: { $in: ["inspected", "completed"] },
        restockedAt: { $exists: false },
      },
      { $set: { restockedAt: new Date() } },
      { new: true, session },
    ).lean<IReturnRequest | null>();

    if (!returnDoc) {
      return { restockedItems: 0 };
    }

    let restockedItems = 0;
    for (const item of returnDoc.items) {
      if (!item.restockable) continue;

      const product = await ProductModel.findById(item.productId)
        .session(session)
        .lean<IProduct | null>();
      if (!product) {
        throw new ApiError(404, "PRODUCT_NOT_FOUND", `Product ${item.productId} not found during restock.`);
      }

      const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
      let previousStock: number;
      let previousReserved: number;

      if (hasVariants) {
        const variant = product.variants.find((v) => v.sku === item.variantSku);
        if (!variant) {
          throw new ApiError(404, "VARIANT_NOT_FOUND", `Variant SKU '${item.variantSku}' not found during restock.`);
        }
        previousStock = variant.stock;
        previousReserved = variant.reservedQuantity;

        await ProductModel.updateOne(
          { _id: item.productId, "variants.sku": item.variantSku },
          { $inc: { "variants.$.stock": item.quantity } },
          { session },
        );
      } else {
        previousStock = product.stock;
        previousReserved = product.reservedQuantity;

        await ProductModel.updateOne(
          { _id: item.productId },
          { $inc: { stock: item.quantity } },
          { session },
        );
      }

      await InventoryLedgerModel.create(
        [
          {
            productId: item.productId,
            variantSku: item.variantSku,
            movementType: "return_restock",
            quantityDelta: item.quantity,
            previousStock,
            newStock: previousStock + item.quantity,
            previousReserved,
            newReserved: previousReserved,
            orderId: returnDoc.orderId,
            referenceId: String(returnDoc._id),
            idempotencyKey: `return_restock:${String(returnDoc._id)}:${item.variantSku}`,
            actorId,
            reason: `Restocked ${item.quantity} unit(s) from approved return ${String(returnDoc._id)}`,
          },
        ],
        { session },
      );

      restockedItems += 1;
    }

    return { restockedItems };
  };

  if (externalSession) {
    return execute(externalSession);
  }

  const session = await mongoose.startSession();
  try {
    let result = { restockedItems: 0 };
    await session.withTransaction(async () => {
      result = await execute(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
