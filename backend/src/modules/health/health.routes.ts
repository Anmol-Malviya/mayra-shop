import { Router } from "express";
import { isDatabaseReady } from "../../config/db.js";
import { sendSuccess, sendError } from "../../utils/response.js";

export const healthRouter = Router();

healthRouter.get("/live", (_req, res) => {
  sendSuccess(res, { status: "alive", uptime: process.uptime() });
});

healthRouter.get("/ready", (_req, res) => {
  if (!isDatabaseReady()) {
    sendError(res, 503, "SERVICE_UNAVAILABLE", "Database connection is not ready.");
    return;
  }
  sendSuccess(res, { status: "ready", database: "connected" });
});
