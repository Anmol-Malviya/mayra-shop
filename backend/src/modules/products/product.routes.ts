import mongoose from "mongoose";
import { Router } from "express";
import { ProductModel, type IProduct } from "./product.model.js";
import { buildProductFilter, buildProductSort, productQuerySchema } from "./product.query.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const productRouter = Router();

productRouter.get("/", async (req, res, next) => {
  try {
    const parsed = productQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const params = parsed.data;
    const filter = buildProductFilter(params, false);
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

productRouter.get("/featured", async (req, res, next) => {
  try {
    const limit = Math.min(24, Math.max(1, Number(req.query.limit ?? 8) || 8));
    const items = await ProductModel.find({ status: "published", featured: true })
      .sort({ showroomOrder: 1, createdAt: -1 })
      .limit(limit)
      .lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

productRouter.get("/new-arrivals", async (req, res, next) => {
  try {
    const limit = Math.min(24, Math.max(1, Number(req.query.limit ?? 8) || 8));
    const items = await ProductModel.find({ status: "published", isNewArrival: true })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(limit)
      .lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

productRouter.get("/related/:productId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      throw new ApiError(400, "INVALID_PRODUCT_ID", "The provided product ID is invalid.");
    }
    const source = await ProductModel.findById(req.params.productId).lean<IProduct | null>();
    if (!source) {
      throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    }
    const related = await ProductModel.find({
      _id: { $ne: source._id },
      status: "published",
      categorySlug: source.categorySlug,
    })
      .sort({ featured: -1, popularity: -1 })
      .limit(4)
      .lean();
    sendSuccess(res, related);
  } catch (err) {
    next(err);
  }
});

productRouter.get("/:slug", async (req, res, next) => {
  try {
    const slug = String(req.params.slug).toLowerCase().trim();
    if (!/^[a-z0-9-]+$/.test(slug)) {
      throw new ApiError(400, "INVALID_SLUG", "Invalid product slug.");
    }
    const product = await ProductModel.findOne({ slug, status: "published" }).lean();
    if (!product) {
      throw new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    }
    sendSuccess(res, product);
  } catch (err) {
    next(err);
  }
});
