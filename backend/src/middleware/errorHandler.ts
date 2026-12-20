import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";
import { sendError } from "../utils/response.js";
import { logger } from "../config/logger.js";

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, "NOT_FOUND", "The requested resource was not found.");
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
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

  logger.error({ err, requestId: res.locals.requestId }, "Unhandled server error");
  sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");
}
