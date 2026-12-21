import crypto from "node:crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { hasPermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

export const uploadRouter = Router();

export const ALLOWED_UPLOAD_FOLDERS = [
  "mayra-ethnic/products",
  "mayra-ethnic/categories",
  "mayra-ethnic/collections",
  "mayra-ethnic/banners",
] as const;

export const ALLOWED_IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"] as const;
export const ALLOWED_VIDEO_FORMATS = ["mp4", "webm"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

const signatureSchema = z.object({
  body: z
    .object({
      folder: z.enum(ALLOWED_UPLOAD_FOLDERS).default("mayra-ethnic/products"),
      resourceType: z.enum(["image", "video"]).default("image"),
      format: z.string().trim().toLowerCase().optional(),
      fileSizeBytes: z.number().int().positive().optional(),
    })
    .strict(),
});

function requireUploadPermission(_req: Request, res: Response, next: NextFunction): void {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser) {
    next(new ApiError(401, "UNAUTHORIZED", "Authentication required."));
    return;
  }
  const allowed =
    hasPermission(authUser.role, "business.products.update", authUser.permissions) ||
    hasPermission(authUser.role, "business.content.manage", authUser.permissions);
  if (!allowed) {
    next(new ApiError(403, "FORBIDDEN", "You do not have permission to upload media."));
    return;
  }
  next();
}

uploadRouter.post(
  "/signature",
  requireAuth,
  requireUploadPermission,
  validate(signatureSchema),
  (req, res, next) => {
    try {
      const { folder, resourceType, format, fileSizeBytes } = req.body as {
        folder: (typeof ALLOWED_UPLOAD_FOLDERS)[number];
        resourceType: "image" | "video";
        format?: string;
        fileSizeBytes?: number;
      };

      const allowedFormats: readonly string[] =
        resourceType === "image" ? ALLOWED_IMAGE_FORMATS : ALLOWED_VIDEO_FORMATS;
      const maxBytes = resourceType === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;

      if (format && !allowedFormats.includes(format)) {
        throw new ApiError(
          422,
          "INVALID_UPLOAD_FORMAT",
          `Format '${format}' is not allowed for ${resourceType}. Allowed: ${allowedFormats.join(", ")}.`,
        );
      }
      if (fileSizeBytes !== undefined && fileSizeBytes > maxBytes) {
        throw new ApiError(
          422,
          "FILE_TOO_LARGE",
          `File size exceeds maximum allowed (${maxBytes} bytes) for ${resourceType}.`,
        );
      }

      if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
        throw new ApiError(
          503,
          "CLOUDINARY_NOT_CONFIGURED",
          "Cloudinary credentials are not configured on this server.",
        );
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const allowedFormatsStr = allowedFormats.join(",");
      const paramsToSign = `allowed_formats=${allowedFormatsStr}&folder=${folder}&timestamp=${timestamp}`;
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
        allowedFormats: [...allowedFormats],
        maxFileSizeBytes: maxBytes,
        signature,
      });
    } catch (err) {
      next(err);
    }
  },
);
