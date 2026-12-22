import mongoose from "mongoose";
import { createClerkClient } from "@clerk/backend";
import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { isDatabaseReady } from "../../config/db.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent, redactSensitiveData } from "../audit/audit.service.js";
import { AuditLogModel } from "../audit/auditLog.model.js";
import { WebhookEventModel } from "../payments/webhookEvent.model.js";
import { SecurityEventModel } from "./securityEvent.model.js";
import { VulnerabilityRecordModel, type IVulnerabilityRecord } from "./vulnerabilityRecord.model.js";
import { AccessReviewModel } from "./accessReview.model.js";

export const securityRouter = Router();

const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  category: z
    .enum([
      "failed_login",
      "unauthorized_request",
      "permission_denied",
      "role_change",
      "invalid_webhook_signature",
      "rate_limit_violation",
    ])
    .optional(),
  actorId: z.string().trim().max(120).optional(),
  requestId: z.string().trim().max(128).optional(),
});

const createAccessReviewSchema = z.object({
  body: z
    .object({
      subjectId: z.string().trim().min(1).max(120),
      rolesReviewed: z.array(z.string().trim().min(1)).min(1),
      result: z.enum(["APPROVED", "REMEDIATION_REQUIRED", "REVOKED"]),
      justification: z.string().trim().min(3).max(1000),
      remediation: z.string().trim().max(1000).optional(),
      nextReviewAt: z.string().datetime({ offset: true }),
    })
    .strict(),
});

const updateVulnerabilitySchema = z.object({
  body: z
    .object({
      status: z
        .enum(["OPEN", "TRIAGED", "IN_PROGRESS", "FIXED", "VERIFIED", "ACCEPTED_RISK", "CLOSED"])
        .optional(),
      ownerId: z.string().trim().nullable().optional(),
      remediation: z.string().max(1000).optional(),
      verification: z.string().max(1000).optional(),
      riskAcceptance: z
        .object({
          justification: z.string().trim().min(3).max(1000),
          approvedBy: z.string().trim().min(1).max(120),
          reviewDueAt: z.string().datetime({ offset: true }),
        })
        .optional(),
    })
    .strict(),
});

securityRouter.use(requireAuth, requirePermission("security.audit.read"));

securityRouter.get("/overview", async (_req, res, next) => {
  try {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [
      criticalEvents,
      highEvents,
      failedAuthCount,
      openCriticalVulns,
      openHighVulns,
      failedWebhooks,
      latestAudit,
    ] = await Promise.all([
      SecurityEventModel.countDocuments({ severity: "CRITICAL", createdAt: { $gte: since24h } }),
      SecurityEventModel.countDocuments({ severity: "HIGH", createdAt: { $gte: since24h } }),
      SecurityEventModel.countDocuments({
        category: { $in: ["failed_login", "unauthorized_request"] },
        createdAt: { $gte: since24h },
      }),
      VulnerabilityRecordModel.countDocuments({
        severity: "CRITICAL",
        status: { $in: ["OPEN", "TRIAGED", "IN_PROGRESS"] },
      }),
      VulnerabilityRecordModel.countDocuments({
        severity: "HIGH",
        status: { $in: ["OPEN", "TRIAGED", "IN_PROGRESS"] },
      }),
      WebhookEventModel.countDocuments({ status: "failed" }),
      AuditLogModel.findOne().sort({ createdAt: -1 }).lean(),
    ]);

    let derivedStatus: "HEALTHY" | "ATTENTION_REQUIRED" | "HIGH_RISK" | "CRITICAL" = "HEALTHY";
    if (criticalEvents > 0 || openCriticalVulns > 0) {
      derivedStatus = "CRITICAL";
    } else if (highEvents > 5 || openHighVulns > 0) {
      derivedStatus = "HIGH_RISK";
    } else if (highEvents > 0 || failedAuthCount >= 10 || failedWebhooks > 0) {
      derivedStatus = "ATTENTION_REQUIRED";
    }

    sendSuccess(res, {
      status: derivedStatus,
      monitoringSource: "internal_security_telemetry",
      lastUpdated: new Date().toISOString(),
      alerts24h: { critical: criticalEvents, high: highEvents },
      failedAuth24h: failedAuthCount,
      openVulnerabilities: { critical: openCriticalVulns, high: openHighVulns },
      failedWebhooks,
      latestAudit,
    });
  } catch (err) {
    next(err);
  }
});

// Read-only security events (no POST/PATCH/DELETE routes).
securityRouter.get("/events", async (req, res, next) => {
  try {
    const parsed = listEventsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const { page, limit, severity, category, actorId, requestId } = parsed.data;
    const filter: Record<string, unknown> = {};
    if (severity) filter.severity = severity;
    if (category) filter.category = category;
    if (actorId) filter.actorId = actorId;
    if (requestId) filter.requestId = requestId;

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SecurityEventModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      SecurityEventModel.countDocuments(filter),
    ]);

    sendSuccess(res, items, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

securityRouter.get("/access-reviews", requirePermission("security.access.read"), async (_req, res, next) => {
  try {
    const reviews = await AccessReviewModel.find().sort({ reviewedAt: -1 }).limit(100).lean();
    sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
});

securityRouter.post(
  "/access-reviews",
  requirePermission("security.access.manage"),
  validate(createAccessReviewSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const created = await AccessReviewModel.create({
        ...req.body,
        reviewerId: authUser.userId,
        reviewedAt: new Date(),
        nextReviewAt: new Date(req.body.nextReviewAt),
      });

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "security.access_review.created",
        resource: `accessReview:${created._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { subjectId: created.subjectId, result: created.result },
        reason: created.justification,
      });

      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

securityRouter.get("/vulnerabilities", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      filter.status = req.query.status.trim().toUpperCase();
    }
    if (typeof req.query.severity === "string" && req.query.severity.trim()) {
      filter.severity = req.query.severity.trim().toUpperCase();
    }
    const items = await VulnerabilityRecordModel.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

securityRouter.patch(
  "/vulnerabilities/:id",
  requirePermission("security.policies.manage"),
  validate(updateVulnerabilitySchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_VULNERABILITY_ID", "Invalid vulnerability ID.");
      }

      const existing = await VulnerabilityRecordModel.findById(req.params.id).lean<IVulnerabilityRecord | null>();
      if (!existing) {
        throw new ApiError(404, "VULNERABILITY_NOT_FOUND", "Vulnerability record not found.");
      }

      const patch: Record<string, unknown> = { ...req.body };
      if (patch.status === "ACCEPTED_RISK") {
        const ra = (patch.riskAcceptance as {
          justification?: string;
          approvedBy?: string;
          reviewDueAt?: string;
        }) ?? existing.riskAcceptance;
        if (!ra?.justification?.trim() || !ra?.approvedBy?.trim() || !ra?.reviewDueAt) {
          throw new ApiError(
            422,
            "RISK_ACCEPTANCE_INCOMPLETE",
            "ACCEPTED_RISK requires justification, approvedBy, and reviewDueAt.",
          );
        }
        patch.riskAcceptance = {
          justification: ra.justification,
          approvedBy: ra.approvedBy,
          reviewDueAt: new Date(ra.reviewDueAt),
        };
      }

      const updated = await VulnerabilityRecordModel.findByIdAndUpdate(
        existing._id,
        { $set: patch },
        { new: true, runValidators: true },
      ).lean<IVulnerabilityRecord | null>();

      const authUser = res.locals.authUser as AuthUser;
      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "security.vulnerability.updated",
        resource: `vulnerability:${existing._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { before: { status: existing.status }, after: patch },
      });

      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);

securityRouter.get("/sessions", requirePermission("security.access.read"), async (req, res, next) => {
  try {
    if (!env.CLERK_SECRET_KEY) {
      throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Clerk is not configured on this server.");
    }
    const clerk = createClerkClient({ secretKey: env.CLERK_SECRET_KEY });
    const userId = typeof req.query.userId === "string" && req.query.userId.trim() ? req.query.userId.trim() : undefined;
    const result = await clerk.sessions.getSessionList({
      ...(userId ? { userId } : {}),
      limit: 50,
    });

    // Return permitted metadata only — NEVER raw session tokens.
    const sessions = (result.data ?? []).map((s) => ({
      id: s.id,
      userId: s.userId,
      status: s.status,
      clientId: s.clientId,
      lastActiveAt: s.lastActiveAt,
      expireAt: s.expireAt,
      updatedAt: s.updatedAt,
    }));

    sendSuccess(res, sessions);
  } catch (err) {
    next(err);
  }
});

securityRouter.post(
  "/sessions/:sessionId/revoke",
  requirePermission("security.sessions.revoke"),
  async (req, res, next) => {
    try {
      if (!env.CLERK_SECRET_KEY) {
        throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Clerk is not configured on this server.");
      }
      const sessionId = String(req.params.sessionId);
      const clerk = createClerkClient({ secretKey: env.CLERK_SECRET_KEY });
      const revoked = await clerk.sessions.revokeSession(sessionId);

      const authUser = res.locals.authUser as AuthUser;
      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "security.session.revoked",
        resource: `session:${sessionId}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { status: revoked.status, targetUserId: revoked.userId },
      });

      sendSuccess(res, { id: revoked.id, status: revoked.status, userId: revoked.userId });
    } catch (err) {
      next(err);
    }
  },
);

securityRouter.get("/webhooks", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      filter.status = req.query.status.trim();
    }
    if (typeof req.query.provider === "string" && req.query.provider.trim()) {
      filter.provider = req.query.provider.trim();
    }
    const items = await WebhookEventModel.find(filter).sort({ receivedAt: -1 }).limit(100).lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

securityRouter.get("/database-health", async (_req, res, next) => {
  try {
    const ready = isDatabaseReady();
    if (!ready || !mongoose.connection.db) {
      sendSuccess(res, { connected: false, latencyMs: null, collections: 0 });
      return;
    }

    const start = Date.now();
    await mongoose.connection.db.admin().ping();
    const latencyMs = Date.now() - start;
    const collections = await mongoose.connection.db.listCollections().toArray();

    sendSuccess(res, {
      connected: true,
      latencyMs,
      collections: collections.length,
      collectionNames: collections.map((c) => c.name).sort(),
    });
  } catch (err) {
    next(err);
  }
});

securityRouter.get("/backup-status", async (_req, res, next) => {
  try {
    const hasConfiguredProvider = Boolean(process.env.BACKUP_PROVIDER?.trim());
    sendSuccess(res, {
      monitoringSource: "provider_backup_policy",
      provider: hasConfiguredProvider ? process.env.BACKUP_PROVIDER!.trim() : "UNCONFIGURED",
      lastUpdated: new Date().toISOString(),
      status: hasConfiguredProvider ? "UNKNOWN" : "NOT_VERIFIED",
      restoreVerified: false,
      retentionPolicy: process.env.BACKUP_RETENTION_POLICY?.trim() || "NOT_VERIFIED",
      rpoTargetHours: 24,
      rtoTargetHours: 8,
      latestSuccessfulBackupAt: null,
      lastRestoreTestAt: null,
    });
  } catch (err) {
    next(err);
  }
});

securityRouter.get("/reports", async (req, res, next) => {
  try {
    const reportType = typeof req.query.type === "string" ? req.query.type : "security_events";
    const limit = Math.min(Number(req.query.limit) || 50, 200);

    let rows: unknown[] = [];
    if (reportType === "access_reviews") {
      rows = await AccessReviewModel.find().sort({ reviewedAt: -1 }).limit(limit).lean();
    } else if (reportType === "vulnerabilities") {
      rows = await VulnerabilityRecordModel.find().sort({ updatedAt: -1 }).limit(limit).lean();
    } else if (reportType === "audit") {
      rows = await AuditLogModel.find().sort({ createdAt: -1 }).limit(limit).lean();
    } else {
      rows = await SecurityEventModel.find().sort({ createdAt: -1 }).limit(limit).lean();
    }

    sendSuccess(res, {
      reportType,
      generatedAt: new Date().toISOString(),
      count: rows.length,
      data: redactSensitiveData(rows),
    });
  } catch (err) {
    next(err);
  }
});
