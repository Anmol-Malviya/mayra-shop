import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { CartModel, type ICart } from "./cart.model.js";
import { ProductModel, type IProduct } from "../products/product.model.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

export const cartRouter = Router();

const addItemSchema = z.object({
  body: z.object({
    productId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"),
    variantSku: z.string().min(1).max(64),
    size: z.string().max(24).default(""),
    color: z.string().max(40).default(""),
    quantity: z.number().int().min(1).max(20).default(1),
  }),
});

const updateItemSchema = z.object({
  body: z.object({
    quantity: z.number().int().min(1).max(20).optional(),
    size: z.string().trim().min(1).max(24).optional(),
  }),
});

function resolveCartOwner(req: { header: (name: string) => string | undefined }, res: { locals: Record<string, unknown> }) {
  const authUser = res.locals.authUser as { userId: string } | undefined;
  const guestSessionId = req.header("x-guest-cart-id")?.trim();
  if (authUser?.userId) return { userId: authUser.userId };
  if (guestSessionId && /^[a-zA-Z0-9_-]{8,128}$/.test(guestSessionId)) return { guestSessionId };
  return null;
}

cartRouter.get("/", async (req, res, next) => {
  try {
    const owner = resolveCartOwner(req, res);
    if (!owner) {
      sendSuccess(res, { items: [], subtotal: 0 });
      return;
    }
    const cart = await CartModel.findOne(owner)
      .populate("items.productId", "name slug images basePrice salePrice status stock reservedQuantity variants")
      .lean<ICart | null>();
    if (!cart) {
      sendSuccess(res, { items: [], subtotal: 0 });
      return;
    }
    const subtotal = cart.items.reduce(
      (sum: number, i: { unitPriceSnapshot: number; quantity: number }) =>
        sum + i.unitPriceSnapshot * i.quantity,
      0,
    );
    sendSuccess(res, { ...cart, subtotal });
  } catch (err) {
    next(err);
  }
});

cartRouter.post("/merge", requireAuth, async (req, res, next) => {
  const userId = res.locals.authUser.userId as string;
  const guestSessionId = (req.body?.guestSessionId ?? req.header("x-guest-cart-id"))?.trim();
  if (!guestSessionId || !/^[a-zA-Z0-9_-]{8,128}$/.test(guestSessionId)) {
    sendSuccess(res, { merged: false, skipped: [], items: [] });
    return;
  }

  const session = await mongoose.startSession();
  try {
    let result: { merged: boolean; skipped: string[]; cart?: unknown } = {
      merged: false,
      skipped: [],
    };

    await session.withTransaction(async () => {
      const guestCart = await CartModel.findOneAndUpdate(
        { guestSessionId, mergedAt: { $exists: false } },
        { $set: { mergedAt: new Date(), mergedIntoUserId: userId, items: [] } },
        { new: false, session },
      );

      if (!guestCart || guestCart.items.length === 0) {
        result = { merged: false, skipped: [] };
        return;
      }

      let userCart = await CartModel.findOne({ userId }).session(session);
      if (!userCart) {
        const [created] = await CartModel.create([{ userId, items: [] }], { session });
        userCart = created;
      }

      const skipped: string[] = [];
      for (const gItem of guestCart.items) {
        const product = await ProductModel.findOne({
          _id: gItem.productId,
          status: "published",
        })
          .session(session)
          .lean<IProduct | null>();
        if (!product) {
          skipped.push(gItem.variantSku);
          continue;
        }

        const hasVariants = (product.variants?.length ?? 0) > 0;
        const variant = hasVariants ? product.variants.find((v) => v.sku === gItem.variantSku) : null;
        if (hasVariants && (!variant || !variant.isActive)) {
          skipped.push(gItem.variantSku);
          continue;
        }

        const available = variant
          ? Math.max(0, variant.stock - (variant.reservedQuantity ?? 0))
          : Math.max(0, product.stock - (product.reservedQuantity ?? 0));
        if (available <= 0) {
          skipped.push(gItem.variantSku);
          continue;
        }

        const price = variant?.priceOverride ?? product.salePrice ?? product.basePrice;
        const existing = userCart.items.find(
          (i: { productId: mongoose.Types.ObjectId; variantSku: string }) =>
            String(i.productId) === String(gItem.productId) && i.variantSku === gItem.variantSku,
        );
        if (existing) {
          existing.quantity = Math.min(available, Math.min(20, existing.quantity + gItem.quantity));
          existing.unitPriceSnapshot = price;
        } else {
          userCart.items.push({
            productId: gItem.productId,
            variantSku: gItem.variantSku,
            size: gItem.size,
            color: gItem.color,
            quantity: Math.min(available, gItem.quantity),
            unitPriceSnapshot: price,
          });
        }
      }

      await userCart.save({ session });
      result = { merged: true, skipped, cart: userCart };
    });

    sendSuccess(res, result);
  } catch (err) {
    next(err);
  } finally {
    await session.endSession();
  }
});

cartRouter.post("/items", validate(addItemSchema), async (req, res, next) => {
  try {
    const owner = resolveCartOwner(req, res);
    if (!owner) throw new ApiError(400, "CART_OWNER_REQUIRED", "Provide authentication or x-guest-cart-id header.");

    const { productId, variantSku, size, color, quantity } = req.body;
    const product = await ProductModel.findOne({ _id: productId, status: "published" }).lean<IProduct | null>();
    if (!product) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product is unavailable.");

    const hasVariants = (product.variants?.length ?? 0) > 0;
    const variant = hasVariants ? product.variants.find((v) => v.sku === variantSku) : null;
    if (hasVariants && (!variant || !variant.isActive)) {
      throw new ApiError(409, "VARIANT_UNAVAILABLE", "Selected variant is invalid or inactive.");
    }
    const availableStock = variant
      ? Math.max(0, variant.stock - (variant.reservedQuantity ?? 0))
      : Math.max(0, product.stock - (product.reservedQuantity ?? 0));
    if (availableStock < quantity) {
      throw new ApiError(409, "INSUFFICIENT_STOCK", "Requested quantity exceeds available stock.");
    }

    const trustedUnitPrice = variant?.priceOverride ?? product.salePrice ?? product.basePrice;
    let cart = await CartModel.findOne(owner);
    if (!cart) {
      cart = await CartModel.create({
        ...owner,
        items: [{ productId, variantSku, size, color, quantity, unitPriceSnapshot: trustedUnitPrice }],
      });
    } else {
      const existing = cart.items.find(
        (i: { productId: mongoose.Types.ObjectId; variantSku: string }) =>
          String(i.productId) === productId && i.variantSku === variantSku,
      );
      if (existing) {
        if (existing.quantity + quantity > availableStock) {
          throw new ApiError(409, "INSUFFICIENT_STOCK", "Updated quantity exceeds available stock.");
        }
        existing.quantity += quantity;
        existing.unitPriceSnapshot = trustedUnitPrice;
      } else {
        cart.items.push({ productId, variantSku, size, color, quantity, unitPriceSnapshot: trustedUnitPrice });
      }
      await cart.save();
    }

    sendSuccess(res, cart, 201);
  } catch (err) {
    next(err);
  }
});

cartRouter.patch("/items/:itemId", validate(updateItemSchema), async (req, res, next) => {
  try {
    const owner = resolveCartOwner(req, res);
    if (!owner) throw new ApiError(401, "UNAUTHORIZED", "Cart owner required.");

    const cart = await CartModel.findOne(owner);
    if (!cart) throw new ApiError(404, "CART_NOT_FOUND", "Cart not found.");

    const item = cart.items.id(req.params.itemId);
    if (!item) throw new ApiError(404, "CART_ITEM_NOT_FOUND", "Cart item not found.");

    const product = await ProductModel.findOne({ _id: item.productId, status: "published" }).lean<IProduct | null>();
    if (!product) {
      throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product is no longer available.");
    }

    const nextSize = req.body.size ?? item.size;
    const nextQuantity = req.body.quantity ?? item.quantity;

    const hasVariants = (product.variants?.length ?? 0) > 0;
    const variant = hasVariants
      ? req.body.size
        ? product.variants.find(
            (v) => v.isActive && v.size === nextSize && (!item.color || !v.color || v.color === item.color),
          ) ?? product.variants.find((v) => v.isActive && v.size === nextSize)
        : product.variants.find((v) => v.sku === item.variantSku)
      : null;

    if (hasVariants && (!variant || !variant.isActive)) {
      throw new ApiError(409, "VARIANT_UNAVAILABLE", "Selected size is no longer available.");
    }

    const availableStock = variant
      ? Math.max(0, variant.stock - (variant.reservedQuantity ?? 0))
      : Math.max(0, product.stock - (product.reservedQuantity ?? 0));

    if (nextQuantity > availableStock) {
      throw new ApiError(409, "INSUFFICIENT_STOCK", "Requested quantity exceeds available stock.");
    }

    item.size = nextSize;
    if (variant) item.variantSku = variant.sku;
    item.quantity = nextQuantity;
    item.unitPriceSnapshot = variant?.priceOverride ?? product.salePrice ?? product.basePrice;
    await cart.save();
    sendSuccess(res, cart);
  } catch (err) {
    next(err);
  }
});

cartRouter.delete("/items/:itemId", async (req, res, next) => {
  try {
    const owner = resolveCartOwner(req, res);
    if (!owner) throw new ApiError(401, "UNAUTHORIZED", "Cart owner required.");

    const cart = await CartModel.findOneAndUpdate(
      owner,
      { $pull: { items: { _id: req.params.itemId } } },
      { new: true },
    ).lean();
    if (!cart) throw new ApiError(404, "CART_NOT_FOUND", "Cart not found.");
    sendSuccess(res, cart);
  } catch (err) {
    next(err);
  }
});

cartRouter.delete("/", async (req, res, next) => {
  try {
    const owner = resolveCartOwner(req, res);
    if (!owner) throw new ApiError(401, "UNAUTHORIZED", "Cart owner required.");

    await CartModel.findOneAndUpdate(owner, { $set: { items: [], couponCode: undefined } });
    sendSuccess(res, { cleared: true });
  } catch (err) {
    next(err);
  }
});
