import crypto from "node:crypto";
import mongoose from "mongoose";
import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";
import { sendError } from "../utils/response.js";
import { logger } from "../config/logger.js";
import { TechnicalIssueModel } from "../modules/developer/technicalIssue.model.js";

function recordTechnicalIssueAsync(params: {
  req: Request;
  requestId?: string;
  code: string;
  message: string;
}): void {
  if (mongoose.connection.readyState !== 1) return;

  const routePath =
    typeof params.req.route?.path === "string"
      ? `${params.req.baseUrl || ""}${params.req.route.path}`
      : params.req.path || "unknown";
  const service = "backend-api";
  const fingerprint = crypto
    .createHash("sha256")
    .update(`${service}:${params.req.method}:${routePath}:${params.code}`)
    .digest("hex");
  const issueKey = `ISS-${fingerprint.slice(0, 8).toUpperCase()}`;
  const now = new Date();

  const update: Record<string, unknown> = {
    $inc: { count: 1 },
    $set: { lastSeenAt: now },
    $setOnInsert: {
      issueKey,
      fingerprint,
      title: `${params.code} on ${params.req.method} ${routePath}: ${params.message}`.slice(0, 240),
      severity: "HIGH",
      category: "server_error",
      service,
      status: "OPEN",
      firstSeenAt: now,
    },
  };

  if (params.requestId) {
    update.$push = {
      requestIds: {
        $each: [params.requestId],
        $slice: -20,
      },
    };
  }

  TechnicalIssueModel.findOneAndUpdate({ fingerprint }, update, { upsert: true }).catch(
    (upsertErr: unknown) => {
      logger.warn({ upsertErr, fingerprint }, "Failed to record grouped technical issue");
    },
  );
}

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, "NOT_FOUND", "The requested resource was not found.");
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    if (err.statusCode >= 500) {
      recordTechnicalIssueAsync({
        req,
        requestId: typeof res.locals.requestId === "string" ? res.locals.requestId : undefined,
        code: err.code,
        message: err.message,
      });
    }
    sendError(
      res,
      err.statusCode,
      err.code,
      err.message,
      Array.isArray(err.details) ? err.details : err.details ? [err.details] : [],
    );
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, "VALIDATION_ERROR", "The submitted information is invalid.", err.issues);
    return;
  }

  const httpErr = err as { status?: number; statusCode?: number; type?: string };
  if (httpErr?.status === 413 || httpErr?.statusCode === 413 || httpErr?.type === "entity.too.large") {
    sendError(res, 413, "PAYLOAD_TOO_LARGE", "Request payload exceeds the maximum allowed size.");
    return;
  }
  if (httpErr?.type === "entity.parse.failed" || (err instanceof SyntaxError && httpErr?.status === 400)) {
    sendError(res, 400, "INVALID_JSON", "Malformed JSON request body.");
    return;
  }

  const message = err instanceof Error ? err.message : "An unexpected error occurred.";
  recordTechnicalIssueAsync({
    req,
    requestId: typeof res.locals.requestId === "string" ? res.locals.requestId : undefined,
    code: "INTERNAL_SERVER_ERROR",
    message,
  });

  logger.error({ err, requestId: res.locals.requestId }, "Unhandled server error");
  sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");
}
