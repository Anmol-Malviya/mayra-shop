import { Router } from "express";
import { CategoryModel } from "./category.model.js";
import { sendSuccess } from "../../utils/response.js";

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
