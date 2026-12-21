import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { ContentPageModel, type IContentPage } from "./contentPage.model.js";
import { BannerModel, type IBanner } from "./banner.model.js";

export const adminCmsRouter = Router();

const seoSchema = z
  .object({
    title: z.string().trim().max(70).optional(),
    description: z.string().trim().max(170).optional(),
    canonicalUrl: z.string().url().optional(),
    noIndex: z.boolean().optional(),
  })
  .optional();

const createPageSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(160),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).min(2).max(160),
      content: z.string().default(""),
      status: z.enum(["draft", "published", "archived"]).default("draft"),
      seo: seoSchema,
    })
    .strict(),
});

const updatePageSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(160).optional(),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).min(2).max(160).optional(),
      content: z.string().optional(),
      status: z.enum(["draft", "published", "archived"]).optional(),
      seo: seoSchema,
    })
    .strict(),
});

const createBannerSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(160),
      imageUrl: z.string().trim().url(),
      altText: z.string().trim().min(1).max(180),
      destinationUrl: z.string().trim().max(500).optional(),
      placement: z.string().trim().max(60).default("home_hero"),
      displayOrder: z.number().int().default(0),
      isActive: z.boolean().default(true),
      publishAt: z.string().datetime({ offset: true }).optional(),
      unpublishAt: z.string().datetime({ offset: true }).optional(),
    })
    .strict(),
});

const updateBannerSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(160).optional(),
      imageUrl: z.string().trim().url().optional(),
      altText: z.string().trim().min(1).max(180).optional(),
      destinationUrl: z.string().trim().max(500).nullable().optional(),
      placement: z.string().trim().max(60).optional(),
      displayOrder: z.number().int().optional(),
      isActive: z.boolean().optional(),
      publishAt: z.string().datetime({ offset: true }).nullable().optional(),
      unpublishAt: z.string().datetime({ offset: true }).nullable().optional(),
    })
    .strict(),
});

function assertPagePublishable(page: {
  title?: string;
  slug?: string;
  seo?: { title?: string; description?: string };
}): void {
  const missing: string[] = [];
  if (!page.title?.trim()) missing.push("title");
  if (!page.slug?.trim()) missing.push("slug");
  if (!page.seo?.title?.trim()) missing.push("seo.title");
  if (!page.seo?.description?.trim()) missing.push("seo.description");
  if (missing.length > 0) {
    throw new ApiError(
      422,
      "PUBLISH_VALIDATION_FAILED",
      `Missing required fields to publish page: ${missing.join(", ")}.`,
    );
  }
}

const cmsAuth = [requireAuth, requirePermission("business.content.manage")];
adminCmsRouter.use("/pages", ...cmsAuth);
adminCmsRouter.use("/banners", ...cmsAuth);

// --- Pages ---
adminCmsRouter.get("/pages", async (_req, res, next) => {
  try {
    const pages = await ContentPageModel.find().sort({ updatedAt: -1 }).lean();
    sendSuccess(res, pages);
  } catch (err) {
    next(err);
  }
});

adminCmsRouter.post("/pages", validate(createPageSchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const payload = { ...req.body };
    if (payload.status === "published") {
      assertPagePublishable(payload);
      payload.publishedAt = new Date();
    }
    const created = await ContentPageModel.create(payload);

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "cms.page.created",
      resource: `page:${created._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: { title: created.title, slug: created.slug, status: created.status } },
    });

    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

adminCmsRouter.patch("/pages/:id", validate(updatePageSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_PAGE_ID", "Invalid page ID.");
    }
    const existing = await ContentPageModel.findById(req.params.id).lean<IContentPage | null>();
    if (!existing) {
      throw new ApiError(404, "PAGE_NOT_FOUND", "Page not found.");
    }

    const patch: Record<string, unknown> = { ...req.body };
    if (patch.status === "published") {
      assertPagePublishable({
        title: (patch.title as string) ?? existing.title,
        slug: (patch.slug as string) ?? existing.slug,
        seo: { ...existing.seo, ...(patch.seo as Record<string, string> | undefined) },
      });
      if (!existing.publishedAt) patch.publishedAt = new Date();
    }

    const updated = await ContentPageModel.findByIdAndUpdate(
      existing._id,
      { $set: patch },
      { new: true, runValidators: true },
    ).lean<IContentPage | null>();

    const authUser = res.locals.authUser as AuthUser;
    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "cms.page.updated",
      resource: `page:${existing._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: patch },
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

// --- Banners ---
adminCmsRouter.get("/banners", async (_req, res, next) => {
  try {
    const banners = await BannerModel.find().sort({ displayOrder: 1, updatedAt: -1 }).lean();
    sendSuccess(res, banners);
  } catch (err) {
    next(err);
  }
});

adminCmsRouter.post("/banners", validate(createBannerSchema), async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const body = req.body;
    const created = await BannerModel.create({
      ...body,
      publishAt: body.publishAt ? new Date(body.publishAt) : undefined,
      unpublishAt: body.unpublishAt ? new Date(body.unpublishAt) : undefined,
    });

    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "cms.banner.created",
      resource: `banner:${created._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: { title: created.title, placement: created.placement, isActive: created.isActive } },
    });

    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

adminCmsRouter.patch("/banners/:id", validate(updateBannerSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_BANNER_ID", "Invalid banner ID.");
    }
    const existing = await BannerModel.findById(req.params.id).lean<IBanner | null>();
    if (!existing) {
      throw new ApiError(404, "BANNER_NOT_FOUND", "Banner not found.");
    }

    const patch: Record<string, unknown> = { ...req.body };
    if (patch.publishAt !== undefined) {
      patch.publishAt = patch.publishAt ? new Date(patch.publishAt as string) : undefined;
    }
    if (patch.unpublishAt !== undefined) {
      patch.unpublishAt = patch.unpublishAt ? new Date(patch.unpublishAt as string) : undefined;
    }

    const updated = await BannerModel.findByIdAndUpdate(
      existing._id,
      { $set: patch },
      { new: true, runValidators: true },
    ).lean<IBanner | null>();

    const authUser = res.locals.authUser as AuthUser;
    await logAuditEvent({
      actor: authUser.userId,
      role: authUser.role,
      action: "cms.banner.updated",
      resource: `banner:${existing._id}`,
      requestId: res.locals.requestId as string | undefined,
      changes: { after: patch },
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});
