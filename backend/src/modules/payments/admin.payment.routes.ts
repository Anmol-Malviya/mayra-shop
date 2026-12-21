import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { PaymentModel } from "./payment.model.js";

export const adminPaymentRouter = Router();

const listPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(["pending", "authorized", "captured", "failed", "partially_refunded", "refunded", "disputed"])
    .optional(),
  providerOrderId: z.string().trim().max(120).optional(),
  providerPaymentId: z.string().trim().max(120).optional(),
  orderId: z.string().optional(),
  reconciled: z.enum(["true", "false"]).optional(),
  from: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  to: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
});

adminPaymentRouter.use(requireAuth, requirePermission("business.payments.read"));

adminPaymentRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listPaymentsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const { page, limit, status, providerOrderId, providerPaymentId, orderId, reconciled, from, to } =
      parsed.data;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (providerOrderId) filter.providerOrderId = providerOrderId;
    if (providerPaymentId) filter.providerPaymentId = providerPaymentId;
    if (orderId) {
      if (!mongoose.isValidObjectId(orderId)) {
        throw new ApiError(400, "INVALID_ORDER_ID", "Invalid orderId.");
      }
      filter.orderId = new mongoose.Types.ObjectId(orderId);
    }
    if (reconciled === "true") {
      filter["verificationMeta.reconciledAt"] = { $exists: true, $ne: null };
    } else if (reconciled === "false") {
      filter["verificationMeta.reconciledAt"] = { $exists: false };
    }
    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range.$gte = new Date(from);
      if (to) range.$lte = new Date(to);
      filter.createdAt = range;
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      PaymentModel.find(filter)
        .select(
          "_id orderId userId provider providerOrderId providerPaymentId amountMinor currency status verificationMeta failureReason rawEventIds createdAt updatedAt",
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PaymentModel.countDocuments(filter),
    ]);

    sendSuccess(
      res,
      items.map((p) => ({
        ...p,
        reconciled: Boolean(p.verificationMeta?.reconciledAt),
      })),
      200,
      { page, limit, total, totalPages: Math.ceil(total / limit) },
    );
  } catch (err) {
    next(err);
  }
});
