import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { AddressModel } from "./address.model.js";
import { indianPhoneRegex, indianPincodeRegex } from "../orders/pricing.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const addressRouter = Router();

const addressBodySchema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z.string().regex(indianPhoneRegex, "Invalid 10-digit Indian phone number"),
  line1: z.string().min(3).max(200),
  line2: z.string().max(200).optional(),
  landmark: z.string().max(120).optional(),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  pincode: z.string().regex(indianPincodeRegex, "Invalid 6-digit Indian PIN code"),
  country: z.string().default("IN"),
  addressType: z.enum(["home", "work", "other"]).default("home"),
  isDefault: z.boolean().default(false),
});

addressRouter.use(requireAuth);

addressRouter.get("/", async (_req, res, next) => {
  try {
    const userId = res.locals.authUser.userId as string;
    const addresses = await AddressModel.find({ userId })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean();
    sendSuccess(res, addresses);
  } catch (err) {
    next(err);
  }
});

addressRouter.post("/", validate(z.object({ body: addressBodySchema })), async (req, res, next) => {
  try {
    const userId = res.locals.authUser.userId as string;
    if (req.body.isDefault) {
      await AddressModel.updateMany({ userId }, { $set: { isDefault: false } });
    }
    const created = await AddressModel.create({ ...req.body, userId });
    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

addressRouter.patch("/:id", validate(z.object({ body: addressBodySchema.partial() })), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_ADDRESS_ID", "Invalid address ID.");
    }
    const userId = res.locals.authUser.userId as string;
    if (req.body.isDefault) {
      await AddressModel.updateMany({ userId }, { $set: { isDefault: false } });
    }
    const updated = await AddressModel.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: req.body },
      { new: true, runValidators: true },
    ).lean();
    if (!updated) throw new ApiError(404, "ADDRESS_NOT_FOUND", "Address not found.");
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

addressRouter.patch("/:id/default", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_ADDRESS_ID", "Invalid address ID.");
    }
    const userId = res.locals.authUser.userId as string;
    const target = await AddressModel.findOne({ _id: req.params.id, userId }).lean();
    if (!target) throw new ApiError(404, "ADDRESS_NOT_FOUND", "Address not found.");

    const session = await mongoose.startSession();
    try {
      let updated: unknown = null;
      await session.withTransaction(async () => {
        await AddressModel.updateMany({ userId }, { $set: { isDefault: false } }, { session });
        updated = await AddressModel.findOneAndUpdate(
          { _id: req.params.id, userId },
          { $set: { isDefault: true } },
          { new: true, session },
        ).lean();
      });
      sendSuccess(res, updated);
    } finally {
      await session.endSession();
    }
  } catch (err) {
    next(err);
  }
});

addressRouter.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_ADDRESS_ID", "Invalid address ID.");
    }
    const userId = res.locals.authUser.userId as string;
    const deleted = await AddressModel.findOneAndDelete({ _id: req.params.id, userId }).lean<{ isDefault?: boolean } | null>();
    if (!deleted) throw new ApiError(404, "ADDRESS_NOT_FOUND", "Address not found.");
    if (deleted.isDefault) {
      const nextDefault = await AddressModel.findOne({ userId }).sort({ createdAt: -1 }).lean<{ _id: mongoose.Types.ObjectId } | null>();
      if (nextDefault) {
        await AddressModel.updateOne({ _id: nextDefault._id }, { $set: { isDefault: true } });
      }
    }
    sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});
