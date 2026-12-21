import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { isDatabaseReady } from "../../config/db.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { hasPermission, requirePermission } from "../../middleware/rbac.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { ScheduledJobRunModel } from "../jobs/scheduledJobRun.model.js";
import { MaintenanceWindowModel, type IMaintenanceWindow } from "./maintenanceWindow.model.js";
import { IncidentModel, type IIncident } from "./incident.model.js";
import { SystemHealthSnapshotModel } from "./systemHealthSnapshot.model.js";

export const operationsRouter = Router();

const createMaintenanceSchema = z.object({
  body: z
    .object({
      key: z.string().trim().toUpperCase().min(2).max(40),
      title: z.string().trim().min(2).max(200),
      description: z.string().max(2000).optional(),
      environment: z.enum(["development", "staging", "production"]).default("production"),
      affectedServices: z.array(z.string().trim().min(1)).default([]),
      startAt: z.string().datetime({ offset: true }),
      endAt: z.string().datetime({ offset: true }),
      impact: z.string().max(500).optional(),
      customerMessage: z.string().trim().min(3).max(500),
    })
    .strict(),
});

const createIncidentSchema = z.object({
  body: z
    .object({
      key: z.string().trim().toUpperCase().min(2).max(40),
      title: z.string().trim().min(2).max(200),
      severity: z.enum(["SEV-1", "SEV-2", "SEV-3", "SEV-4"]),
      category: z.string().trim().min(1).max(80),
      affectedServices: z.array(z.string().trim().min(1)).default([]),
      impact: z.string().max(1000).optional(),
    })
    .strict(),
});

const updateIncidentSchema = z.object({
  body: z
    .object({
      status: z.enum(["OPEN", "INVESTIGATING", "MITIGATED", "RESOLVED", "CLOSED"]).optional(),
      severity: z.enum(["SEV-1", "SEV-2", "SEV-3", "SEV-4"]).optional(),
      rootCause: z.string().max(2000).optional(),
      resolution: z.string().max(2000).optional(),
      note: z.string().max(1000).optional(),
    })
    .strict(),
});

operationsRouter.use(requireAuth, requirePermission("ops.health.read"));

operationsRouter.get("/overview", async (_req, res, next) => {
  try {
    const [snapshots, activeMaintenance, recentJobFailures, openIncidents] = await Promise.all([
      SystemHealthSnapshotModel.find().sort({ timestamp: -1 }).limit(10).lean(),
      MaintenanceWindowModel.find({
        status: { $in: ["SCHEDULED", "IN_PROGRESS", "APPROVED"] },
      })
        .sort({ startAt: 1 })
        .lean(),
      ScheduledJobRunModel.find({ status: "failed" }).sort({ startedAt: -1 }).limit(10).lean(),
      IncidentModel.find({ status: { $in: ["OPEN", "INVESTIGATING", "MITIGATED"] } })
        .sort({ severity: 1, createdAt: -1 })
        .lean(),
    ]);

    sendSuccess(res, {
      monitoringSource: "internal_operations_telemetry",
      lastUpdated: new Date().toISOString(),
      healthSnapshots: snapshots,
      activeMaintenance,
      recentJobFailures,
      openIncidents,
    });
  } catch (err) {
    next(err);
  }
});

operationsRouter.get("/maintenance", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      filter.status = req.query.status.trim().toUpperCase();
    }
    const items = await MaintenanceWindowModel.find(filter).sort({ startAt: -1 }).limit(100).lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

operationsRouter.post(
  "/maintenance",
  requirePermission("ops.infrastructure.manage"),
  validate(createMaintenanceSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const body = req.body;
      const startAt = new Date(body.startAt);
      const endAt = new Date(body.endAt);
      if (endAt <= startAt) {
        throw new ApiError(422, "INVALID_WINDOW", "endAt must be after startAt.");
      }

      const created = await MaintenanceWindowModel.create({
        ...body,
        startAt,
        endAt,
        ownerId: authUser.userId,
        status: "PENDING_APPROVAL",
      });

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "maintenance.requested",
        resource: `maintenance:${created._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { key: created.key, status: created.status },
      });

      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

async function transitionMaintenance(
  id: string,
  allowedFrom: string[],
  targetStatus: "APPROVED" | "IN_PROGRESS" | "COMPLETED",
  actorId: string,
  role: string,
  requestId?: string,
) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "INVALID_MAINTENANCE_ID", "Invalid maintenance window ID.");
  }

  const existing = await MaintenanceWindowModel.findById(id).lean<IMaintenanceWindow | null>();
  if (!existing) {
    throw new ApiError(404, "MAINTENANCE_NOT_FOUND", "Maintenance window not found.");
  }
  if (!allowedFrom.includes(existing.status)) {
    throw new ApiError(
      409,
      "INVALID_TRANSITION",
      `Cannot transition maintenance window from '${existing.status}' to '${targetStatus}'.`,
    );
  }

  const updated = await MaintenanceWindowModel.findOneAndUpdate(
    { _id: existing._id, status: existing.status },
    {
      $set: {
        status: targetStatus,
        ...(targetStatus === "APPROVED" ? { approverId: actorId } : {}),
      },
    },
    { new: true },
  ).lean<IMaintenanceWindow | null>();

  await logAuditEvent({
    actor: actorId,
    role,
    action: `maintenance.${targetStatus.toLowerCase()}`,
    resource: `maintenance:${existing._id}`,
    requestId,
    changes: { before: { status: existing.status }, after: { status: targetStatus } },
  });

  return updated;
}

operationsRouter.post("/maintenance/:id/approve", async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const canApprove =
      hasPermission(authUser.role, "ops.infrastructure.manage", authUser.permissions) ||
      hasPermission(authUser.role, "eng.releases.manage", authUser.permissions);
    if (!canApprove) {
      throw new ApiError(403, "FORBIDDEN", "You do not have permission to approve maintenance windows.");
    }
    const updated = await transitionMaintenance(
      String(req.params.id),
      ["DRAFT", "PENDING_APPROVAL"],
      "APPROVED",
      authUser.userId,
      authUser.role,
      res.locals.requestId as string | undefined,
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

operationsRouter.post(
  "/maintenance/:id/start",
  requirePermission("ops.infrastructure.manage"),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const updated = await transitionMaintenance(
        String(req.params.id),
        ["APPROVED", "SCHEDULED"],
        "IN_PROGRESS",
        authUser.userId,
        authUser.role,
        res.locals.requestId as string | undefined,
      );
      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);

operationsRouter.post(
  "/maintenance/:id/complete",
  requirePermission("ops.infrastructure.manage"),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const updated = await transitionMaintenance(
        String(req.params.id),
        ["IN_PROGRESS"],
        "COMPLETED",
        authUser.userId,
        authUser.role,
        res.locals.requestId as string | undefined,
      );
      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);

operationsRouter.get("/jobs", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.jobName === "string" && req.query.jobName.trim()) {
      filter.jobName = req.query.jobName.trim();
    }
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      filter.status = req.query.status.trim();
    }
    const jobs = await ScheduledJobRunModel.find(filter).sort({ startedAt: -1 }).limit(100).lean();
    sendSuccess(res, jobs);
  } catch (err) {
    next(err);
  }
});

operationsRouter.get("/incidents", requirePermission("ops.incidents.read"), async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      filter.status = req.query.status.trim().toUpperCase();
    }
    if (typeof req.query.severity === "string" && req.query.severity.trim()) {
      filter.severity = req.query.severity.trim().toUpperCase();
    }
    const items = await IncidentModel.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
});

operationsRouter.post(
  "/incidents",
  requirePermission("ops.incidents.manage"),
  validate(createIncidentSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const created = await IncidentModel.create({
        ...req.body,
        ownerId: authUser.userId,
        status: "OPEN",
        timeline: [
          { status: "OPEN", note: "Incident opened", actorId: authUser.userId, at: new Date() },
        ],
      });

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "incident.created",
        resource: `incident:${created._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { key: created.key, severity: created.severity },
      });

      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

operationsRouter.patch(
  "/incidents/:id",
  requirePermission("ops.incidents.manage"),
  validate(updateIncidentSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_INCIDENT_ID", "Invalid incident ID.");
      }
      const existing = await IncidentModel.findById(req.params.id).lean<IIncident | null>();
      if (!existing) {
        throw new ApiError(404, "INCIDENT_NOT_FOUND", "Incident not found.");
      }

      const authUser = res.locals.authUser as AuthUser;
      const { note, ...fields } = req.body as Record<string, any>;
      const updateOps: Record<string, unknown> = { $set: fields };
      if (note || fields.status) {
        updateOps.$push = {
          timeline: {
            status: fields.status ?? existing.status,
            note: note ?? `Status updated to ${fields.status}`,
            actorId: authUser.userId,
            at: new Date(),
          },
        };
      }

      const updated = await IncidentModel.findByIdAndUpdate(existing._id, updateOps, {
        new: true,
        runValidators: true,
      }).lean<IIncident | null>();

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "incident.updated",
        resource: `incident:${existing._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { before: { status: existing.status }, after: fields },
      });

      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);

operationsRouter.get("/health", async (_req, res, next) => {
  try {
    const dbReady = isDatabaseReady();
    let dbLatencyMs: number | null = null;
    if (dbReady && mongoose.connection.db) {
      const start = Date.now();
      await mongoose.connection.db.admin().ping();
      dbLatencyMs = Date.now() - start;
    }

    const latestSnapshot = await SystemHealthSnapshotModel.findOne()
      .sort({ timestamp: -1 })
      .lean();

    sendSuccess(res, {
      status: dbReady ? "ready" : "degraded",
      uptimeSeconds: Math.round(process.uptime()),
      database: dbReady ? "connected" : "disconnected",
      dbLatencyMs,
      latestSnapshot,
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});
