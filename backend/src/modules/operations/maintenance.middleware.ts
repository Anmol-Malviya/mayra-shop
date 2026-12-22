import crypto from "node:crypto";
import mongoose from "mongoose";
import type { Request, Response, NextFunction } from "express";
import { logger } from "../../config/logger.js";
import { sendError } from "../../utils/response.js";
import { MaintenanceWindowModel } from "./maintenanceWindow.model.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const EXEMPT_PREFIXES = [
  "/health",
  "/api/v1/webhooks",
  "/api/v1/payments/webhook",
  "/api/v1/operations",
  "/api/v1/security",
  "/api/v1/developer",
];

function tokensMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Controlled maintenance mode middleware (SRS v3.0 §8.5).
 * Returns 503 with `customerMessage` on mutating storefront routes when an IN_PROGRESS
 * maintenance window is active, while letting health checks, webhooks, and authorized bypass pass.
 */
export async function maintenanceModeMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!MUTATING_METHODS.has(req.method)) {
    next();
    return;
  }

  if (EXEMPT_PREFIXES.some((prefix) => req.path.startsWith(prefix))) {
    next();
    return;
  }

  const bypassHeader = req.header("x-maintenance-bypass");
  const configuredBypass = process.env.MAINTENANCE_BYPASS_TOKEN;
  if (bypassHeader && configuredBypass && tokensMatch(bypassHeader, configuredBypass)) {
    next();
    return;
  }

  const failClosed = process.env.MAINTENANCE_FAIL_CLOSED === "true";

  if (mongoose.connection.readyState !== 1) {
    if (failClosed) {
      sendError(res, 503, "MAINTENANCE_CHECK_UNAVAILABLE", "Service temporarily unavailable.");
      return;
    }
    next();
    return;
  }

  try {
    const active = await MaintenanceWindowModel.findOne({ status: "IN_PROGRESS" })
      .select("customerMessage key endAt")
      .lean<{ customerMessage: string; key: string; endAt: Date } | null>();

    if (active) {
      sendError(
        res,
        503,
        "MAINTENANCE_MODE",
        active.customerMessage || "We are performing scheduled maintenance. Please check back shortly.",
        [{ key: active.key, estimatedEndAt: active.endAt }],
      );
      return;
    }
  } catch (err) {
    logger.warn({ err, path: req.path }, "Maintenance window lookup failed");
    if (failClosed) {
      sendError(res, 503, "MAINTENANCE_CHECK_UNAVAILABLE", "Service temporarily unavailable.");
      return;
    }
  }

  next();
}
