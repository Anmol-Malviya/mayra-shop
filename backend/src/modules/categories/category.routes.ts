import { Router } from "express";
import { CategoryModel } from "./category.model.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const categoryRouter = Router();

categoryRouter.get("/", async (_req, res, next) => {
  try {
    const categories = await CategoryModel.find({ status: "active" })
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
});

categoryRouter.get("/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug.trim().toLowerCase();
    const category = await CategoryModel.findOne({ slug, status: "active" }).lean();
    if (!category) {
      throw new ApiError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }
    sendSuccess(res, category);
  } catch (err) {
    next(err);
  }
});
