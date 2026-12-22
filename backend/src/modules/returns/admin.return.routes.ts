import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { canTransitionReturn } from "../../utils/stateMachines.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { enqueueNotification } from "../notifications/notification.service.js";
import { ReturnRequestModel, type IReturnRequest } from "./returnRequest.model.js";
import { restockApprovedReturn } from "./return.routes.js";

export const adminReturnRouter = Router();

const listReturnsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(["requested", "approved", "rejected", "pickup_scheduled", "received", "inspected", "completed"])
    .optional(),
  orderId: z.string().optional(),
  userId: z.string().trim().max(120).optional(),
});

const reviewSchema = z.object({
  body: z
    .object({
      reviewNotes: z.string().trim().max(500).optional(),
      inspectionResult: z.string().trim().max(500).optional(),
      restockNow: z.boolean().optional(),
      restockableSkus: z.array(z.string().trim().min(1)).optional(),
    })
    .strict(),
});

adminReturnRouter.use(requireAuth, requirePermission("business.returns.manage"));

adminReturnRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listReturnsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const { page, limit, status, orderId, userId } = parsed.data;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (userId) filter.userId = userId;
    if (orderId) {
      if (!mongoose.isValidObjectId(orderId)) {
        throw new ApiError(400, "INVALID_ORDER_ID", "Invalid orderId.");
      }
      filter.orderId = new mongoose.Types.ObjectId(orderId);
    }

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

adminReturnRouter.post("/:id/approve", validate(reviewSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_RETURN_ID", "Invalid return request ID.");
    }
    const authUser = res.locals.authUser as AuthUser;
    const existing = await ReturnRequestModel.findById(req.params.id).lean<IReturnRequest | null>();
    if (!existing) {
      throw new ApiError(404, "RETURN_NOT_FOUND", "Return request not found.");
    }
    if (!canTransitionReturn(existing.status, "approved")) {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        `Cannot approve return request in status '${existing.status}'.`,
      );
    }

    const { reviewNotes, inspectionResult, restockNow, restockableSkus } = req.body as {
      reviewNotes?: string;
      inspectionResult?: string;
      restockNow?: boolean;
      restockableSkus?: string[];
    };

    const updatedItems = restockableSkus
      ? existing.items.map((item) => ({
          ...item,
          restockable: restockableSkus.includes(item.variantSku),
        }))
      : existing.items;

    let updated: IReturnRequest | null = null;
    let restockedItems = 0;

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const nextDoc = await ReturnRequestModel.findOneAndUpdate(
          { _id: existing._id, status: existing.status },
          {
            $set: {
              status: restockNow ? "completed" : "approved",
              reviewedBy: authUser.userId,
              ...(reviewNotes ? { reviewNotes } : {}),
              ...(inspectionResult ? { inspectionResult } : {}),
              items: updatedItems,
            },
          },
          { new: true, session },
        ).lean<IReturnRequest | null>();

        if (!nextDoc) {
          throw new ApiError(409, "RETURN_STATE_CONFLICT", "Return request changed concurrently.");
        }

        if (restockNow) {
          const restockResult = await restockApprovedReturn(
            String(nextDoc._id),
            authUser.userId,
            session,
          );
          restockedItems = restockResult.restockedItems;
        }

        updated = nextDoc;
      });
    } finally {
      await session.endSession();
    }

    if (!updated) {
      throw new ApiError(409, "RETURN_STATE_CONFLICT", "Return request changed concurrently.");
    }
    const finalUpdated: IReturnRequest = updated;

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "return.approved",
      resource: `return:${finalUpdated._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: {
        before: { status: existing.status },
        after: { status: finalUpdated.status, restockedItems },
      },
      reason: reviewNotes,
    });

    await enqueueNotification({
      userId: existing.userId,
      type: "return_updated",
      template: "return_updated",
      dedupeKey: `return_updated:${String(finalUpdated._id)}:${finalUpdated.status}`,
      payload: {
        orderId: String(existing.orderId),
        returnRequestId: String(finalUpdated._id),
        status: finalUpdated.status,
      },
    });

    sendSuccess(res, { ...finalUpdated, restockedItems });
  } catch (err) {
    next(err);
  }
});

adminReturnRouter.post("/:id/reject", validate(reviewSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_RETURN_ID", "Invalid return request ID.");
    }
    const authUser = res.locals.authUser as AuthUser;
    const existing = await ReturnRequestModel.findById(req.params.id).lean<IReturnRequest | null>();
    if (!existing) {
      throw new ApiError(404, "RETURN_NOT_FOUND", "Return request not found.");
    }
    if (!canTransitionReturn(existing.status, "rejected")) {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        `Cannot reject return request in status '${existing.status}'.`,
      );
    }

    const { reviewNotes, inspectionResult } = req.body as {
      reviewNotes?: string;
      inspectionResult?: string;
    };

    const updated = await ReturnRequestModel.findOneAndUpdate(
      { _id: existing._id, status: existing.status },
      {
        $set: {
          status: "rejected",
          reviewedBy: authUser.userId,
          ...(reviewNotes ? { reviewNotes } : {}),
          ...(inspectionResult ? { inspectionResult } : {}),
        },
      },
      { new: true },
    ).lean<IReturnRequest | null>();

    if (!updated) {
      throw new ApiError(409, "RETURN_STATE_CONFLICT", "Return request changed concurrently.");
    }

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "return.rejected",
      resource: `return:${updated._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: {
        before: { status: existing.status },
        after: { status: "rejected" },
      },
      reason: reviewNotes,
    });

    await enqueueNotification({
      userId: existing.userId,
      type: "return_updated",
      template: "return_updated",
      dedupeKey: `return_updated:${String(updated._id)}:rejected`,
      payload: {
        orderId: String(existing.orderId),
        returnRequestId: String(updated._id),
        status: "rejected",
      },
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});
