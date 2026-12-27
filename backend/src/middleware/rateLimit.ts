import rateLimit from "express-rate-limit";
import type { Request, Response } from "express";
import { recordSecurityEvent } from "../modules/security/security.service.js";

function createLimitHandler(scope: string) {
  return (req: Request, res: Response, _next: unknown, options: { statusCode: number }) => {
    recordSecurityEvent({
      category: "rate_limit_violation",
      severity: scope === "global" ? "MEDIUM" : "HIGH",
      requestId: res.locals.requestId as string | undefined,
      resource: `${scope}:${req.originalUrl}`,
    });
    res.status(options.statusCode).json({
      success: false,
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests, please try again later.",
        details: [],
      },
    });
  };
}

/** Global API limiter: 300 requests per 15 minutes per IP. */
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler("global"),
});

/** Strict limiter for checkout, payment, and refund mutations. */
export const checkoutRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler("checkout"),
});

/** Limiter for webhook endpoints (high burst tolerance, still bounded). */
export const webhookRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler("webhook"),
});

/** Limiter for admin and security routes. */
export const adminRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler("admin"),
});
