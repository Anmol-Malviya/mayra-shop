import { Router } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { ContentPageModel } from "./contentPage.model.js";
import { BannerModel } from "./banner.model.js";

export const cmsRouter = Router();

cmsRouter.get("/pages/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug.trim().toLowerCase();
    const page = await ContentPageModel.findOne({ slug, status: "published" }).lean();
    if (!page) {
      throw new ApiError(404, "PAGE_NOT_FOUND", "Page not found.");
    }
    sendSuccess(res, page);
  } catch (err) {
    next(err);
  }
});

cmsRouter.get("/banners", async (req, res, next) => {
  try {
    const now = new Date();
    const filter: Record<string, unknown> = {
      isActive: true,
      $and: [
        { $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: now } }] },
        { $or: [{ unpublishAt: { $exists: false } }, { unpublishAt: null }, { unpublishAt: { $gt: now } }] },
      ],
    };
    if (typeof req.query.placement === "string" && req.query.placement.trim()) {
      filter.placement = req.query.placement.trim();
    }

    const banners = await BannerModel.find(filter).sort({ displayOrder: 1, createdAt: -1 }).lean();
    sendSuccess(res, banners);
  } catch (err) {
    next(err);
  }
});
