import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { ProductModel } from "./product.model.js";
import { buildProductFilter, buildProductSort, productQuerySchema } from "./product.query.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";
import { logAuditEvent } from "../audit/audit.service.js";

export const adminProductRouter = Router();

const variantSchema = z.object({
  sku: z.string().min(1).max(64),
  size: z.string().min(1).max(24),
  color: z.string().min(1).max(40),
  priceOverride: z.number().nonnegative().optional(),
  stock: z.number().int().nonnegative(),
  reservedQuantity: z.number().int().nonnegative().default(0),
  isActive: z.boolean().default(true),
  imageUrl: z.string().url().optional(),
});

const imageSchema = z.object({
  url: z.string().url(),
  publicId: z.string().optional(),
  alt: z.string().max(160).default(""),
  isPrimary: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
});

const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(160),
    slug: z.string().min(2).max(160).regex(/^[a-z0-9-]+$/),
    brand: z.string().max(80).default("MAYRA ETHNIC"),
    description: z.string().min(1),
    shortDescription: z.string().max(300).optional(),
    sku: z.string().min(2).max(64),
    categorySlug: z.string().min(1).max(80),
    collectionSlugs: z.array(z.string()).default([]),
    images: z.array(imageSchema).default([]),
    basePrice: z.number().nonnegative(),
    salePrice: z.number().nonnegative().optional(),
    variants: z.array(variantSchema).default([]),
    sizes: z.array(z.string()).default([]),
    colors: z.array(z.string()).default([]),
    fabric: z.string().max(160).optional(),
    careInstructions: z.string().max(500).optional(),
    highlights: z.array(z.string().max(160)).default([]),
    stock: z.number().int().nonnegative().default(0),
    status: z.enum(["draft", "published", "archived"]).default("draft"),
    featured: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
    isBestseller: z.boolean().default(false),
    showroomOrder: z.number().int().optional(),
    taxRate: z.number().min(0).max(28).default(12),
    tags: z.array(z.string()).default([]),
    seo: z
      .object({
        title: z.string().max(70).optional(),
        description: z.string().max(170).optional(),
        canonicalUrl: z.string().url().optional(),
        noIndex: z.boolean().optional(),
      })
      .optional(),
  }),
});

const statusSchema = z.object({
  body: z.object({
    status: z.enum(["draft", "published", "archived"]),
  }),
});

adminProductRouter.use(requireAuth);

adminProductRouter.get("/", requirePermission("business.products.read"), async (req, res, next) => {
  try {
    const parsed = productQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    const params = parsed.data;
    const filter = buildProductFilter(params, true);
    if (typeof req.query.status === "string" && ["draft", "published", "archived"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const sort = buildProductSort(params.sort);
    const skip = (params.page - 1) * params.limit;

    const [items, total] = await Promise.all([
      ProductModel.find(filter).sort(sort).skip(skip).limit(params.limit).lean(),
      ProductModel.countDocuments(filter),
    ]);

    sendSuccess(res, items, 200, {
      page: params.page,
      limit: params.limit,
      total,
      totalPages: Math.ceil(total / params.limit),
    });
  } catch (err) {
    next(err);
  }
});

adminProductRouter.get("/:id", requirePermission("business.products.read"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_PRODUCT_ID", "Invalid product ID.");
    }
    const product = await ProductModel.findById(req.params.id).lean();
    if (!product) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    sendSuccess(res, product);
  } catch (err) {
    next(err);
  }
});

adminProductRouter.post(
  "/",
  requirePermission("business.products.create"),
  validate(createProductSchema),
  async (req, res, next) => {
    try {
      const payload = { ...req.body };
      if (payload.status === "published") payload.publishedAt = new Date();
      const created = await ProductModel.create(payload);
      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

adminProductRouter.patch("/:id", requirePermission("business.products.update"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_PRODUCT_ID", "Invalid product ID.");
    }
    const updated = await ProductModel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();
    if (!updated) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");

    const authUser = res.locals.authUser as AuthUser;
    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "product.updated",
      resource: `product:${req.params.id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: req.body as Record<string, unknown> },
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

adminProductRouter.patch(
  "/:id/status",
  requirePermission("business.products.publish"),
  validate(statusSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_PRODUCT_ID", "Invalid product ID.");
      }
      const existing = await ProductModel.findById(req.params.id).select("status").lean<{ status?: string } | null>();
      if (!existing) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");

      const update: Record<string, unknown> = { status: req.body.status };
      if (req.body.status === "published") update.publishedAt = new Date();
      const updated = await ProductModel.findByIdAndUpdate(req.params.id, update, {
        new: true,
        runValidators: true,
      }).lean();
      if (!updated) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");

      const authUser = res.locals.authUser as AuthUser;
      const action =
        req.body.status === "published"
          ? "product.published"
          : req.body.status === "archived"
            ? "product.archived"
            : "product.status.updated";

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action,
        resource: `product:${req.params.id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          before: { status: existing.status },
          after: { status: req.body.status },
        },
      });

      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);

adminProductRouter.delete("/:id", requirePermission("business.products.delete"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_PRODUCT_ID", "Invalid product ID.");
    }
    const existing = await ProductModel.findById(req.params.id).select("status").lean<{ status?: string } | null>();
    if (!existing) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");

    const archived = await ProductModel.findByIdAndUpdate(
      req.params.id,
      { status: "archived" },
      { new: true },
    ).lean();
    if (!archived) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");

    const authUser = res.locals.authUser as AuthUser;
    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "product.archived",
      resource: `product:${req.params.id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: {
        before: { status: existing.status },
        after: { status: "archived" },
      },
    });

    sendSuccess(res, archived);
  } catch (err) {
    next(err);
  }
});
