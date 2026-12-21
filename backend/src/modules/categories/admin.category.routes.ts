import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { CategoryModel, type ICategory } from "./category.model.js";

export const adminCategoryRouter = Router();

const seoSchema = z
  .object({
    title: z.string().max(70).optional(),
    description: z.string().max(170).optional(),
    canonicalUrl: z.string().url().optional(),
    noIndex: z.boolean().optional(),
  })
  .optional();

const createCategorySchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(100),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).min(2).max(120),
      description: z.string().trim().max(400).optional(),
      imageUrl: z.string().url().optional(),
      parentSlug: z.string().trim().toLowerCase().optional(),
      parentId: z
        .string()
        .refine((v) => mongoose.isValidObjectId(v), "Invalid parentId")
        .nullable()
        .optional(),
      status: z.enum(["active", "inactive"]).default("active"),
      displayOrder: z.number().int().default(0),
      seo: seoSchema,
    })
    .strict(),
});

const updateCategorySchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).min(2).max(120).optional(),
      description: z.string().trim().max(400).optional(),
      imageUrl: z.string().url().optional(),
      parentSlug: z.string().trim().toLowerCase().nullable().optional(),
      parentId: z
        .string()
        .refine((v) => mongoose.isValidObjectId(v), "Invalid parentId")
        .nullable()
        .optional(),
      status: z.enum(["active", "inactive"]).optional(),
      displayOrder: z.number().int().optional(),
      seo: seoSchema,
    })
    .strict(),
});

/**
 * Walks up parentId references to detect circular category hierarchies.
 */
async function wouldCreateHierarchyCycle(
  categoryId: string,
  candidateParentId: string,
): Promise<boolean> {
  if (categoryId === candidateParentId) return true;

  const visited = new Set<string>([categoryId]);
  let cursor: string | null = candidateParentId;

  for (let depth = 0; depth < 25 && cursor; depth += 1) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);

    const parent: { parentId?: mongoose.Types.ObjectId | null } | null = await CategoryModel.findById(cursor)
      .select("parentId")
      .lean<{ parentId?: mongoose.Types.ObjectId | null } | null>();
    if (!parent?.parentId) return false;
    cursor = String(parent.parentId);
  }

  return Boolean(cursor && visited.has(cursor));
}

adminCategoryRouter.use(requireAuth, requirePermission("business.products.update"));

adminCategoryRouter.post("/", validate(createCategorySchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const payload = { ...req.body };
    if (payload.parentId) {
      const parentExists = await CategoryModel.findById(payload.parentId).lean();
      if (!parentExists) {
        throw new ApiError(422, "INVALID_HIERARCHY", "Parent category does not exist.");
      }
      payload.parentId = new mongoose.Types.ObjectId(payload.parentId);
    }

    const created = await CategoryModel.create(payload);

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "category.created",
      resource: `category:${created._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: { name: created.name, slug: created.slug, parentId: created.parentId } },
    });

    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

adminCategoryRouter.patch("/:id", validate(updateCategorySchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_CATEGORY_ID", "Invalid category ID.");
    }
    const existing = await CategoryModel.findById(req.params.id).lean<ICategory | null>();
    if (!existing) {
      throw new ApiError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }

    const patch: Record<string, unknown> = { ...req.body };
    if (typeof req.body.parentId === "string") {
      const parentExists = await CategoryModel.findById(req.body.parentId).lean();
      if (!parentExists) {
        throw new ApiError(422, "INVALID_HIERARCHY", "Parent category does not exist.");
      }
      const isCycle = await wouldCreateHierarchyCycle(String(req.params.id), req.body.parentId);
      if (isCycle) {
        throw new ApiError(
          422,
          "INVALID_HIERARCHY",
          "Setting this parentId would create a circular category hierarchy.",
        );
      }
      patch.parentId = new mongoose.Types.ObjectId(req.body.parentId);
    }

    const updated = await CategoryModel.findByIdAndUpdate(
      existing._id,
      { $set: patch },
      { new: true, runValidators: true },
    ).lean<ICategory | null>();

    const authUser = res.locals.authUser as AuthUser;
    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "category.updated",
      resource: `category:${existing._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: patch },
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});
