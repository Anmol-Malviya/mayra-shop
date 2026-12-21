import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { fromMinorUnits, toMinorUnits } from "../orders/pricing.js";
import { CouponModel, type ICoupon } from "./coupon.model.js";
import { CouponRedemptionModel } from "./couponRedemption.model.js";

export const adminCouponRouter = Router();

const listCouponsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  isActive: z.enum(["true", "false"]).optional(),
  search: z.string().trim().max(40).optional(),
});

const createCouponSchema = z.object({
  body: z
    .object({
      code: z.string().trim().toUpperCase().min(2).max(40),
      discountType: z.enum(["percentage", "fixed"]),
      discountValue: z.number().min(0),
      discountValueMinor: z.number().int().min(0).optional(),
      minOrderValue: z.number().min(0).default(0),
      minOrderValueMinor: z.number().int().min(0).optional(),
      maxDiscount: z.number().min(0).optional(),
      maxDiscountMinor: z.number().int().min(0).optional(),
      validFrom: z.string().datetime({ offset: true }).optional(),
      validUntil: z.string().datetime({ offset: true }).optional(),
      usageLimit: z.number().int().min(1).optional(),
      perUserLimit: z.number().int().min(1).optional(),
      applicableCategoryIds: z.array(z.string().trim().min(1)).optional(),
      applicableProductIds: z.array(z.string().trim().min(1)).optional(),
      stackable: z.boolean().default(false),
      isActive: z.boolean().default(true),
    })
    .strict(),
});

const updateCouponSchema = z.object({
  body: z
    .object({
      discountValue: z.number().min(0).optional(),
      discountValueMinor: z.number().int().min(0).optional(),
      minOrderValue: z.number().min(0).optional(),
      minOrderValueMinor: z.number().int().min(0).optional(),
      maxDiscount: z.number().min(0).optional(),
      maxDiscountMinor: z.number().int().min(0).optional(),
      validFrom: z.string().datetime({ offset: true }).nullable().optional(),
      validUntil: z.string().datetime({ offset: true }).nullable().optional(),
      usageLimit: z.number().int().min(1).nullable().optional(),
      perUserLimit: z.number().int().min(1).nullable().optional(),
      applicableCategoryIds: z.array(z.string().trim().min(1)).optional(),
      applicableProductIds: z.array(z.string().trim().min(1)).optional(),
      stackable: z.boolean().optional(),
      isActive: z.boolean().optional(),
      reason: z.string().trim().max(300).optional(),
    })
    .strict(),
});

adminCouponRouter.use(requireAuth, requirePermission("business.coupons.manage"));

adminCouponRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listCouponsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const { page, limit, isActive, search } = parsed.data;
    const filter: Record<string, unknown> = {};
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (search) filter.code = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      CouponModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      CouponModel.countDocuments(filter),
    ]);

    sendSuccess(
      res,
      items.map((c) => ({
        ...c,
        usageSummary: {
          usedCount: c.usedCount,
          usageLimit: c.usageLimit ?? null,
          remaining: c.usageLimit !== undefined ? Math.max(0, c.usageLimit - c.usedCount) : null,
        },
      })),
      200,
      { page, limit, total, totalPages: Math.ceil(total / limit) },
    );
  } catch (err) {
    next(err);
  }
});

adminCouponRouter.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_COUPON_ID", "Invalid coupon ID.");
    }
    const coupon = await CouponModel.findById(req.params.id).lean<ICoupon | null>();
    if (!coupon) {
      throw new ApiError(404, "COUPON_NOT_FOUND", "Coupon not found.");
    }
    const redemptions = await CouponRedemptionModel.find({ couponId: coupon._id })
      .sort({ redeemedAt: -1 })
      .limit(50)
      .lean();

    sendSuccess(res, {
      ...coupon,
      usageSummary: {
        usedCount: coupon.usedCount,
        usageLimit: coupon.usageLimit ?? null,
        remaining: coupon.usageLimit !== undefined ? Math.max(0, coupon.usageLimit - coupon.usedCount) : null,
        redemptions,
      },
    });
  } catch (err) {
    next(err);
  }
});

adminCouponRouter.post("/", validate(createCouponSchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const body = req.body;
    const minOrderValueMinor = body.minOrderValueMinor ?? toMinorUnits(body.minOrderValue);
    const discountValueMinor =
      body.discountType === "fixed"
        ? (body.discountValueMinor ?? toMinorUnits(body.discountValue))
        : undefined;
    const maxDiscountMinor =
      body.maxDiscountMinor ??
      (body.maxDiscount !== undefined ? toMinorUnits(body.maxDiscount) : undefined);

    const created = await CouponModel.create({
      ...body,
      minOrderValue: fromMinorUnits(minOrderValueMinor),
      minOrderValueMinor,
      ...(discountValueMinor !== undefined ? { discountValueMinor } : {}),
      ...(maxDiscountMinor !== undefined ? { maxDiscountMinor } : {}),
      currency: "INR",
      validFrom: body.validFrom ? new Date(body.validFrom) : undefined,
      validUntil: body.validUntil ? new Date(body.validUntil) : undefined,
    });

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "coupon.created",
      resource: `coupon:${created._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: { code: created.code, discountType: created.discountType, isActive: created.isActive } },
    });

    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

adminCouponRouter.patch("/:id", validate(updateCouponSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_COUPON_ID", "Invalid coupon ID.");
    }
    const existing = await CouponModel.findById(req.params.id).lean<ICoupon | null>();
    if (!existing) {
      throw new ApiError(404, "COUPON_NOT_FOUND", "Coupon not found.");
    }

    const { reason, ...patch } = req.body as Record<string, any>;
    const setFields: Record<string, unknown> = { ...patch };
    if (patch.validFrom !== undefined) {
      setFields.validFrom = patch.validFrom ? new Date(patch.validFrom) : undefined;
    }
    if (patch.validUntil !== undefined) {
      setFields.validUntil = patch.validUntil ? new Date(patch.validUntil) : undefined;
    }
    if (patch.minOrderValueMinor !== undefined) {
      setFields.minOrderValue = fromMinorUnits(patch.minOrderValueMinor);
    } else if (patch.minOrderValue !== undefined) {
      setFields.minOrderValueMinor = toMinorUnits(patch.minOrderValue);
    }
    if (patch.maxDiscountMinor !== undefined) {
      setFields.maxDiscount = fromMinorUnits(patch.maxDiscountMinor);
    } else if (patch.maxDiscount !== undefined) {
      setFields.maxDiscountMinor = toMinorUnits(patch.maxDiscount);
    }

    const updated = await CouponModel.findByIdAndUpdate(
      existing._id,
      { $set: setFields },
      { new: true, runValidators: true },
    ).lean<ICoupon | null>();

    const authUser = res.locals.authUser as AuthUser;
    const action =
      patch.isActive === false && existing.isActive ? "coupon.deactivated" : "coupon.updated";

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action,
      resource: `coupon:${existing._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: {
        before: { isActive: existing.isActive, usageLimit: existing.usageLimit },
        after: setFields,
      },
      reason,
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});
