import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { CollectionModel, type ICollection } from "./collection.model.js";

export const adminCollectionRouter = Router();

const seoSchema = z
  .object({
    title: z.string().max(70).optional(),
    description: z.string().max(170).optional(),
    canonicalUrl: z.string().url().optional(),
    noIndex: z.boolean().optional(),
  })
  .optional();

const createCollectionSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(120),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).min(2).max(120),
      description: z.string().trim().max(500).optional(),
      imageUrl: z.string().url().optional(),
      productIds: z
        .array(z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"))
        .default([]),
      featured: z.boolean().default(false),
      status: z.enum(["active", "inactive"]).default("active"),
      publishAt: z.string().datetime({ offset: true }).optional(),
      unpublishAt: z.string().datetime({ offset: true }).optional(),
      displayOrder: z.number().int().default(0),
      seo: seoSchema,
    })
    .strict(),
});

const updateCollectionSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).min(2).max(120).optional(),
      description: z.string().trim().max(500).optional(),
      imageUrl: z.string().url().optional(),
      productIds: z
        .array(z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid productId"))
        .optional(),
      featured: z.boolean().optional(),
      status: z.enum(["active", "inactive"]).optional(),
      publishAt: z.string().datetime({ offset: true }).nullable().optional(),
      unpublishAt: z.string().datetime({ offset: true }).nullable().optional(),
      displayOrder: z.number().int().optional(),
      seo: seoSchema,
    })
    .strict(),
});

adminCollectionRouter.use(requireAuth, requirePermission("business.products.update"));

adminCollectionRouter.post("/", validate(createCollectionSchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const body = req.body;
    const created = await CollectionModel.create({
      ...body,
      productIds: (body.productIds ?? []).map((id: string) => new mongoose.Types.ObjectId(id)),
      publishAt: body.publishAt ? new Date(body.publishAt) : undefined,
      unpublishAt: body.unpublishAt ? new Date(body.unpublishAt) : undefined,
    });

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "collection.created",
      resource: `collection:${created._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: { name: created.name, slug: created.slug, featured: created.featured } },
    });

    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

adminCollectionRouter.patch("/:id", validate(updateCollectionSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_COLLECTION_ID", "Invalid collection ID.");
    }
    const existing = await CollectionModel.findById(req.params.id).lean<ICollection | null>();
    if (!existing) {
      throw new ApiError(404, "COLLECTION_NOT_FOUND", "Collection not found.");
    }

    const patch: Record<string, unknown> = { ...req.body };
    if (req.body.productIds) {
      patch.productIds = req.body.productIds.map((id: string) => new mongoose.Types.ObjectId(id));
    }
    if (req.body.publishAt !== undefined) {
      patch.publishAt = req.body.publishAt ? new Date(req.body.publishAt) : undefined;
    }
    if (req.body.unpublishAt !== undefined) {
      patch.unpublishAt = req.body.unpublishAt ? new Date(req.body.unpublishAt) : undefined;
    }

    const updated = await CollectionModel.findByIdAndUpdate(
      existing._id,
      { $set: patch },
      { new: true, runValidators: true },
    ).lean<ICollection | null>();

    const authUser = res.locals.authUser as AuthUser;
    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "collection.updated",
      resource: `collection:${existing._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: patch },
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});
