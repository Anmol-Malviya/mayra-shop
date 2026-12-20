import { Router } from "express";
import { CollectionModel } from "./collection.model.js";
import { sendSuccess } from "../../utils/response.js";

export const collectionRouter = Router();

collectionRouter.get("/", async (_req, res, next) => {
  try {
    const collections = await CollectionModel.find({ status: "active" })
      .sort({ featured: -1, displayOrder: 1, name: 1 })
      .lean();
    sendSuccess(res, collections);
  } catch (err) {
    next(err);
  }
});
