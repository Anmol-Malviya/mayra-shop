import { Router } from "express";
import { CollectionModel } from "./collection.model.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const collectionRouter = Router();

collectionRouter.get("/", async (_req, res, next) => {
  try {
    const now = new Date();
    const collections = await CollectionModel.find({
      status: "active",
      $and: [
        { $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: now } }] },
        { $or: [{ unpublishAt: { $exists: false } }, { unpublishAt: null }, { unpublishAt: { $gt: now } }] },
      ],
    })
      .sort({ featured: -1, displayOrder: 1, name: 1 })
      .lean();
    sendSuccess(res, collections);
  } catch (err) {
    next(err);
  }
});

collectionRouter.get("/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug.trim().toLowerCase();
    const now = new Date();
    const collection = await CollectionModel.findOne({
      slug,
      status: "active",
      $and: [
        { $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: now } }] },
        { $or: [{ unpublishAt: { $exists: false } }, { unpublishAt: null }, { unpublishAt: { $gt: now } }] },
      ],
    }).lean();
    if (!collection) {
      throw new ApiError(404, "COLLECTION_NOT_FOUND", "Collection not found.");
    }
    sendSuccess(res, collection);
  } catch (err) {
    next(err);
  }
});
