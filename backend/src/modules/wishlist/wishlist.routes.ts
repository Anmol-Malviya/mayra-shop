import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { WishlistModel } from "./wishlist.model.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const wishlistRouter = Router();

const addSchema = z.object({
  body: z.object({
    productId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"),
  }),
});

wishlistRouter.use(requireAuth);

wishlistRouter.get("/", async (_req, res, next) => {
  try {
    const userId = res.locals.authUser.userId as string;
    const wishlist = await WishlistModel.findOne({ userId }).populate("productIds").lean();
    sendSuccess(res, wishlist ?? { userId, productIds: [] });
  } catch (err) {
    next(err);
  }
});

wishlistRouter.post("/items", validate(addSchema), async (req, res, next) => {
  try {
    const userId = res.locals.authUser.userId as string;
    const updated = await WishlistModel.findOneAndUpdate(
      { userId },
      { $addToSet: { productIds: req.body.productId } },
      { new: true, upsert: true },
    ).lean();
    sendSuccess(res, updated, 201);
  } catch (err) {
    next(err);
  }
});

wishlistRouter.delete("/items/:productId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      throw new ApiError(400, "INVALID_PRODUCT_ID", "Invalid product ID.");
    }
    const userId = res.locals.authUser.userId as string;
    const updated = await WishlistModel.findOneAndUpdate(
      { userId },
      { $pull: { productIds: req.params.productId } },
      { new: true },
    ).lean();
    sendSuccess(res, updated ?? { userId, productIds: [] });
  } catch (err) {
    next(err);
  }
});
