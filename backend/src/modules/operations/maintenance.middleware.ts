import mongoose from "mongoose";
import type { Request, Response, NextFunction } from "express";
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

/**
 * Controlled maintenance mode middleware (SRS v3.0 §8.5).
 * Returns 503 with `customerMessage` on mutating storefront routes when an IN_PROGRESS
 * maintenance window is active, while letting health checks, webhooks, and bypass requests pass.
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
  if (bypassHeader && process.env.MAINTENANCE_BYPASS_TOKEN && bypassHeader === process.env.MAINTENANCE_BYPASS_TOKEN) {
    next();
    return;
  }

  if (mongoose.connection.readyState !== 1) {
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
  } catch {
    // Fail open on telemetry/lookup hiccup so healthy traffic isn't blocked.
  }

  next();
}
