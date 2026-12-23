import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { createClerkClient } from "@clerk/backend";
import { env } from "../../config/env.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { UserModel } from "./user.model.js";

export const userRouter = Router();
export const adminUserRouter = Router();

const updateMeSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(1).max(120).optional(),
      phone: z.string().trim().min(7).max(20).optional(),
      avatar: z.string().trim().url().max(500).optional(),
    })
    .strict(),
});

const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["active", "suspended", "deactivated", "deleted"]).optional(),
  search: z.string().trim().max(100).optional(),
});

const updateUserStatusSchema = z.object({
  body: z
    .object({
      status: z.enum(["active", "suspended", "deactivated"]),
      reason: z.string().trim().max(500).optional(),
    })
    .strict(),
});

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// --- Authenticated Customer / User routes (/api/v1/users) ---
userRouter.use(requireAuth);

async function ensureUserRecord(clerkUserId: string) {
  let user = await UserModel.findOne({ clerkUserId }).lean();
  if (user) return user;

  let email = `${clerkUserId}@placeholder.local`;
  let name: string | undefined;
  let avatar: string | undefined;

  if (env.CLERK_SECRET_KEY) {
    try {
      const clerk = createClerkClient({ secretKey: env.CLERK_SECRET_KEY });
      const cu = await clerk.users.getUser(clerkUserId);
      email = cu.emailAddresses?.[0]?.emailAddress?.toLowerCase() ?? email;
      name = [cu.firstName, cu.lastName].filter(Boolean).join(" ") || cu.username || undefined;
      avatar = cu.imageUrl || undefined;
    } catch {
      // Fallback to placeholder email if Clerk lookup fails
    }
  }

  user = await UserModel.findOneAndUpdate(
    { clerkUserId },
    {
      $setOnInsert: {
        clerkUserId,
        email,
        name,
        avatar,
        status: "active",
      },
    },
    { upsert: true, new: true },
  ).lean();

  return user;
}

userRouter.get("/me", async (_req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const user = await ensureUserRecord(authUser.clerkId);
    sendSuccess(res, {
      ...user,
      role: authUser.role,
    });
  } catch (err) {
    next(err);
  }
});

userRouter.patch("/me", validate(updateMeSchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    await ensureUserRecord(authUser.clerkId);
    const allowed: Record<string, unknown> = {};
    if (req.body.name !== undefined) allowed.name = req.body.name;
    if (req.body.phone !== undefined) allowed.phone = req.body.phone;
    if (req.body.avatar !== undefined) allowed.avatar = req.body.avatar;

    const updated = await UserModel.findOneAndUpdate(
      { clerkUserId: authUser.clerkId },
      { $set: allowed },
      { new: true, runValidators: true },
    ).lean();

    if (!updated) {
      throw new ApiError(404, "USER_NOT_FOUND", "User profile not found.");
    }
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

userRouter.delete("/me", async (_req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const deleted = await UserModel.findOneAndUpdate(
      { clerkUserId: authUser.clerkId },
      { $set: { status: "deleted", deletedAt: new Date() } },
      { new: true },
    ).lean();

    if (!deleted) {
      throw new ApiError(404, "USER_NOT_FOUND", "User profile not found.");
    }
    sendSuccess(res, { id: deleted._id, status: deleted.status, deletedAt: deleted.deletedAt });
  } catch (err) {
    next(err);
  }
});

// --- Admin User routes (/api/v1/admin/users) ---
adminUserRouter.use(requireAuth);

adminUserRouter.get(
  "/",
  requirePermission("business.customers.read"),
  async (req, res, next) => {
    try {
      const parsed = listUsersQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        next(parsed.error);
        return;
      }

      const { page, limit, status, search } = parsed.data;
      const filter: Record<string, unknown> = {};
      if (status) filter.status = status;
      if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ email: regex }, { name: regex }, { phone: regex }];
      }

      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        UserModel.countDocuments(filter),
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

adminUserRouter.get(
  "/:id",
  requirePermission("business.customers.read"),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_USER_ID", "Invalid user ID.");
      }
      const user = await UserModel.findById(req.params.id).lean();
      if (!user) {
        throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
      }
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  },
);

adminUserRouter.patch(
  "/:id/status",
  requirePermission("business.customers.update"),
  validate(updateUserStatusSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_USER_ID", "Invalid user ID.");
      }

      const existing = await UserModel.findById(req.params.id).lean();
      if (!existing) {
        throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
      }

      const updated = await UserModel.findByIdAndUpdate(
        req.params.id,
        { $set: { status: req.body.status } },
        { new: true, runValidators: true },
      ).lean();

      if (!updated) {
        throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
      }

      const authUser = res.locals.authUser as AuthUser;
      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "user.status.updated",
        resource: `user:${updated._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          before: { status: existing.status },
          after: { status: updated.status },
        },
        reason: req.body.reason,
      });

      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);
