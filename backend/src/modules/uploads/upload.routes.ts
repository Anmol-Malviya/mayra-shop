import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { requireAuth } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const uploadRouter = Router();

const signatureSchema = z.object({
  body: z.object({
    folder: z.string().regex(/^[a-z0-9/_-]+$/i).max(120).default("mayra-ethnic/products"),
    resourceType: z.enum(["image", "video", "raw"]).default("image"),
  }),
});

uploadRouter.post(
  "/signature",
  requireAuth,
  requirePermission("products.update"),
  validate(signatureSchema),
  (req, res, next) => {
    try {
      if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
        throw new ApiError(
          503,
          "CLOUDINARY_NOT_CONFIGURED",
          "Cloudinary credentials are not configured on this server.",
        );
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const { folder, resourceType } = req.body as { folder: string; resourceType: string };
      const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
      const signature = crypto
        .createHash("sha1")
        .update(`${paramsToSign}${env.CLOUDINARY_API_SECRET}`)
        .digest("hex");

      sendSuccess(res, {
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        apiKey: env.CLOUDINARY_API_KEY,
        timestamp,
        folder,
        resourceType,
        signature,
      });
    } catch (err) {
      next(err);
    }
  },
);
