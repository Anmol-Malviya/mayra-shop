import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { InventoryLedgerModel, type IInventoryLedgerEntry } from "./inventoryLedger.model.js";
import { InventoryReservationModel } from "./reservation.model.js";

export const adminInventoryRouter = Router();

const listInventoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  lowStock: z.enum(["true", "false"]).optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

const listLedgerQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  productId: z.string().optional(),
  variantSku: z.string().trim().max(64).optional(),
  movementType: z
    .enum(["reserve", "release", "confirm", "expire", "manual_adjust", "return_restock"])
    .optional(),
  orderId: z.string().optional(),
  actorId: z.string().trim().max(120).optional(),
  from: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  to: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
});

const adjustmentSchema = z.object({
  body: z
    .object({
      productId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"),
      variantSku: z.string().trim().min(1).max(64),
      operation: z.enum(["receipt", "adjustment", "damage", "reconciliation"]),
      quantityDelta: z.number().int().refine((v) => v !== 0, "quantityDelta must be non-zero"),
      reason: z.string().trim().min(3).max(250),
      referenceId: z.string().trim().min(1).max(120),
    })
    .strict(),
});

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

adminInventoryRouter.use(requireAuth);

adminInventoryRouter.get(
  "/",
  requirePermission("business.inventory.read"),
  async (req, res, next) => {
    try {
      const parsed = listInventoryQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        next(parsed.error);
        return;
      }

      const { page, limit, lowStock, search, status } = parsed.data;
      const filter: Record<string, unknown> = {};
      if (status) filter.status = status;
      if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ name: regex }, { sku: regex }, { "variants.sku": regex }];
      }

      const products = await ProductModel.find(filter)
        .select("name sku status stock reservedQuantity lowStockThreshold variants")
        .sort({ updatedAt: -1 })
        .lean<IProduct[]>();

      const rows: Array<{
        productId: string;
        productName: string;
        status: string;
        variantSku: string;
        size?: string;
        color?: string;
        onHand: number;
        reserved: number;
        available: number;
        lowStockThreshold: number;
        isLowStock: boolean;
      }> = [];

      for (const p of products) {
        const threshold = p.lowStockThreshold ?? 5;
        if (Array.isArray(p.variants) && p.variants.length > 0) {
          for (const v of p.variants) {
            const onHand = v.stock;
            const reserved = v.reservedQuantity;
            const available = Math.max(0, onHand - reserved);
            const isLowStock = available <= threshold;
            if (lowStock === "true" && !isLowStock) continue;
            if (search) {
              const s = search.toLowerCase();
              const matches =
                p.name.toLowerCase().includes(s) ||
                p.sku.toLowerCase().includes(s) ||
                v.sku.toLowerCase().includes(s);
              if (!matches) continue;
            }
            rows.push({
              productId: String(p._id),
              productName: p.name,
              status: p.status,
              variantSku: v.sku,
              size: v.size,
              color: v.color,
              onHand,
              reserved,
              available,
              lowStockThreshold: threshold,
              isLowStock,
            });
          }
        } else {
          const onHand = p.stock;
          const reserved = p.reservedQuantity;
          const available = Math.max(0, onHand - reserved);
          const isLowStock = available <= threshold;
          if (lowStock === "true" && !isLowStock) continue;
          rows.push({
            productId: String(p._id),
            productName: p.name,
            status: p.status,
            variantSku: p.sku,
            onHand,
            reserved,
            available,
            lowStockThreshold: threshold,
            isLowStock,
          });
        }
      }

      const total = rows.length;
      const skip = (page - 1) * limit;
      const items = rows.slice(skip, skip + limit);

      sendSuccess(res, items, 200, {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    } catch (err) {
      next(err);
    }
  },
);

// Register /ledger BEFORE /:productId/:variantSku so "ledger" is never parsed as :productId
adminInventoryRouter.get(
  "/ledger",
  requirePermission("business.inventory.read"),
  async (req, res, next) => {
    try {
      const parsed = listLedgerQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        next(parsed.error);
        return;
      }

      const { page, limit, productId, variantSku, movementType, orderId, actorId, from, to } =
        parsed.data;
      const filter: Record<string, unknown> = {};
      if (productId) {
        if (!mongoose.isValidObjectId(productId)) {
          throw new ApiError(400, "INVALID_PRODUCT_ID", "Invalid productId.");
        }
        filter.productId = new mongoose.Types.ObjectId(productId);
      }
      if (orderId) {
        if (!mongoose.isValidObjectId(orderId)) {
          throw new ApiError(400, "INVALID_ORDER_ID", "Invalid orderId.");
        }
        filter.orderId = new mongoose.Types.ObjectId(orderId);
      }
      if (variantSku) filter.variantSku = variantSku;
      if (movementType) filter.movementType = movementType;
      if (actorId) filter.actorId = actorId;
      if (from || to) {
        const range: Record<string, Date> = {};
        if (from) range.$gte = new Date(from);
        if (to) range.$lte = new Date(to);
        filter.createdAt = range;
      }

      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        InventoryLedgerModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        InventoryLedgerModel.countDocuments(filter),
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
  },
);

adminInventoryRouter.get(
  "/:productId/:variantSku",
  requirePermission("business.inventory.read"),
  async (req, res, next) => {
    try {
      const { productId, variantSku } = req.params;
      if (!mongoose.isValidObjectId(productId)) {
        throw new ApiError(400, "INVALID_PRODUCT_ID", "Invalid productId.");
      }

      const product = await ProductModel.findById(productId).lean<IProduct | null>();
      if (!product) {
        throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");
      }

      const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
      let onHand: number;
      let reserved: number;
      let isActive = true;
      let size: string | undefined;
      let color: string | undefined;

      if (hasVariants) {
        const variant = product.variants.find((v) => v.sku === variantSku);
        if (!variant) {
          throw new ApiError(404, "VARIANT_NOT_FOUND", `Variant SKU '${variantSku}' not found.`);
        }
        onHand = variant.stock;
        reserved = variant.reservedQuantity;
        isActive = variant.isActive;
        size = variant.size;
        color = variant.color;
      } else {
        onHand = product.stock;
        reserved = product.reservedQuantity;
      }

      const activeReservations = await InventoryReservationModel.find({
        productId: product._id,
        variantSku,
        status: "ACTIVE",
      })
        .sort({ expiresAt: 1 })
        .lean();

      const lowStockThreshold = product.lowStockThreshold ?? 5;
      const available = Math.max(0, onHand - reserved);

      sendSuccess(res, {
        productId: String(product._id),
        productName: product.name,
        variantSku,
        size,
        color,
        isActive,
        onHand,
        reserved,
        available,
        lowStockThreshold,
        isLowStock: available <= lowStockThreshold,
        activeReservations,
      });
    } catch (err) {
      next(err);
    }
  },
);

adminInventoryRouter.post(
  "/adjustments",
  requirePermission("business.inventory.update"),
  validate(adjustmentSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const idemKey =
        (req.header("idempotency-key")?.trim() || req.header("x-idempotency-key")?.trim()) ?? "";
      if (!idemKey || idemKey.length < 8) {
        throw new ApiError(
          400,
          "IDEMPOTENCY_KEY_REQUIRED",
          "A client-provided Idempotency-Key header (min 8 chars) is required.",
        );
      }

      const existingLedger = await InventoryLedgerModel.findOne({
        idempotencyKey: idemKey,
      }).lean<IInventoryLedgerEntry | null>();
      if (existingLedger) {
        sendSuccess(res, existingLedger, 200, { idempotentReplay: true });
        return;
      }

      const { productId, variantSku, operation, quantityDelta, reason, referenceId } = req.body as {
        productId: string;
        variantSku: string;
        operation: "receipt" | "adjustment" | "damage" | "reconciliation";
        quantityDelta: number;
        reason: string;
        referenceId: string;
      };

      let ledgerEntry!: IInventoryLedgerEntry;
      let previousStock = 0;
      let newStock = 0;

      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const product = await ProductModel.findById(productId)
            .session(session)
            .lean<IProduct | null>();
          if (!product) {
            throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");
          }

          const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
          let previousReserved = 0;

          if (hasVariants) {
            const variant = product.variants.find((v) => v.sku === variantSku);
            if (!variant) {
              throw new ApiError(404, "VARIANT_NOT_FOUND", `Variant SKU '${variantSku}' not found.`);
            }
            previousStock = variant.stock;
            previousReserved = variant.reservedQuantity;
            newStock = previousStock + quantityDelta;

            if (newStock < 0 || newStock < previousReserved) {
              throw new ApiError(
                409,
                "INVARIANT_VIOLATION",
                `Adjustment would result in invalid stock (${newStock}) relative to reserved quantity (${previousReserved}).`,
              );
            }

            const updateResult = await ProductModel.updateOne(
              {
                _id: product._id,
                variants: {
                  $elemMatch: {
                    sku: variantSku,
                    stock: previousStock,
                    reservedQuantity: previousReserved,
                  },
                },
              },
              { $inc: { "variants.$.stock": quantityDelta } },
              { session },
            );

            if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
              throw new ApiError(
                409,
                "INVENTORY_CONFLICT",
                "Inventory changed concurrently; retry adjustment.",
              );
            }
          } else {
            previousStock = product.stock;
            previousReserved = product.reservedQuantity;
            newStock = previousStock + quantityDelta;

            if (newStock < 0 || newStock < previousReserved) {
              throw new ApiError(
                409,
                "INVARIANT_VIOLATION",
                `Adjustment would result in invalid stock (${newStock}) relative to reserved quantity (${previousReserved}).`,
              );
            }

            const updateResult = await ProductModel.updateOne(
              {
                _id: product._id,
                stock: previousStock,
                reservedQuantity: previousReserved,
              },
              { $inc: { stock: quantityDelta } },
              { session },
            );

            if (updateResult.matchedCount !== 1 || updateResult.modifiedCount !== 1) {
              throw new ApiError(
                409,
                "INVENTORY_CONFLICT",
                "Inventory changed concurrently; retry adjustment.",
              );
            }
          }

          const [created] = await InventoryLedgerModel.create(
            [
              {
                productId: product._id,
                variantSku,
                movementType: "manual_adjust",
                quantityDelta,
                previousStock,
                newStock,
                previousReserved,
                newReserved: previousReserved,
                referenceId,
                idempotencyKey: idemKey,
                actorId: authUser.userId,
                reason: `[${operation}] ${reason}`.slice(0, 300),
              },
            ],
            { session },
          );
          ledgerEntry = created;
        });
      } finally {
        await session.endSession();
      }

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "inventory.adjusted",
        resource: `inventory:${productId}:${variantSku}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          operation,
          quantityDelta,
          previousStock,
          newStock,
          referenceId,
        },
        reason,
      });

      sendSuccess(res, ledgerEntry, 201);
    } catch (err) {
      next(err);
    }
  },
);
