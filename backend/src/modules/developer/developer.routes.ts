import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { isDatabaseReady } from "../../config/db.js";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { hasPermission, requirePermission } from "../../middleware/rbac.js";
import { getApiMetricsSnapshot } from "../../middleware/metrics.js";
import { validate } from "../../middleware/validate.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { logAuditEvent, redactSensitiveData } from "../audit/audit.service.js";
import { DeveloperProjectModel } from "./developerProject.model.js";
import { EngineeringTaskModel, type IEngineeringTask } from "./engineeringTask.model.js";
import { TechnicalIssueModel, type ITechnicalIssue } from "./technicalIssue.model.js";
import { ReleaseModel } from "./release.model.js";
import { ChangeRequestModel, type IChangeRequest } from "./changeRequest.model.js";

export const developerRouter = Router();

const createProjectSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(160),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).min(2).max(160),
      description: z.string().trim().max(1000).optional(),
      status: z.enum(["planned", "active", "on_hold", "completed", "archived"]).default("active"),
      startDate: z.string().datetime({ offset: true }).optional(),
      targetDate: z.string().datetime({ offset: true }).optional(),
    })
    .strict(),
});

const createTaskSchema = z.object({
  body: z
    .object({
      taskKey: z.string().trim().toUpperCase().min(2).max(40),
      projectId: z
        .string()
        .refine((v) => mongoose.isValidObjectId(v), "Invalid projectId")
        .optional(),
      title: z.string().trim().min(2).max(200),
      description: z.string().trim().max(2000).optional(),
      module: z.string().trim().min(1).max(80),
      priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
      status: z
        .enum([
          "BACKLOG",
          "TODO",
          "IN_PROGRESS",
          "IN_REVIEW",
          "BLOCKED",
          "TESTING",
          "COMPLETED",
          "CANCELLED",
        ])
        .default("TODO"),
      assigneeId: z.string().trim().optional(),
      dueDate: z.string().datetime({ offset: true }).optional(),
      acceptanceCriteria: z.string().max(2000).optional(),
      dependencies: z.array(z.string().trim()).default([]),
      prRef: z.string().max(200).optional(),
    })
    .strict(),
});

const updateTaskSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(200).optional(),
      description: z.string().trim().max(2000).optional(),
      priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).optional(),
      status: z
        .enum([
          "BACKLOG",
          "TODO",
          "IN_PROGRESS",
          "IN_REVIEW",
          "BLOCKED",
          "TESTING",
          "COMPLETED",
          "CANCELLED",
        ])
        .optional(),
      assigneeId: z.string().trim().nullable().optional(),
      prRef: z.string().max(200).optional(),
      completionEvidence: z.string().max(1000).optional(),
    })
    .strict(),
});

const updateIssueSchema = z.object({
  body: z
    .object({
      status: z.enum(["OPEN", "ACKNOWLEDGED", "INVESTIGATING", "FIXED", "VERIFIED", "CLOSED"]).optional(),
      ownerId: z.string().trim().nullable().optional(),
      severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).optional(),
      releaseRef: z.string().trim().max(80).optional(),
    })
    .strict(),
});

const createReleaseSchema = z.object({
  body: z
    .object({
      version: z.string().trim().min(1).max(60),
      environment: z.enum(["development", "staging", "production"]),
      branch: z.string().trim().min(1).max(120),
      commitSha: z.string().trim().min(4).max(64),
      changelog: z.string().max(4000).optional(),
      features: z.array(z.string().trim()).default([]),
      fixes: z.array(z.string().trim()).default([]),
      knownIssues: z.array(z.string().trim()).default([]),
      testEvidence: z.string().max(1000).optional(),
      rollbackRef: z.string().max(120).optional(),
      changeRequestId: z
        .string()
        .refine((v) => mongoose.isValidObjectId(v), "Invalid changeRequestId")
        .optional(),
    })
    .strict(),
});

const createChangeRequestSchema = z.object({
  body: z
    .object({
      key: z.string().trim().toUpperCase().min(2).max(40),
      title: z.string().trim().min(2).max(200),
      reason: z.string().trim().min(3).max(1000),
      affectedModules: z.array(z.string().trim().min(1)).default([]),
      riskLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
      dbSecurityImpact: z.string().max(1000).optional(),
      rollbackPlan: z.string().trim().min(3).max(1000),
      tests: z.string().max(1000).optional(),
    })
    .strict(),
});

developerRouter.use(requireAuth, requirePermission("eng.docs.read"));

developerRouter.get("/overview", async (_req, res, next) => {
  try {
    const dbReady = isDatabaseReady();
    const [latestRelease, openIssues, criticalIssues, pendingChangeRequests, recentTasks] =
      await Promise.all([
        ReleaseModel.findOne().sort({ createdAt: -1 }).lean(),
        TechnicalIssueModel.countDocuments({ status: { $in: ["OPEN", "ACKNOWLEDGED", "INVESTIGATING"] } }),
        TechnicalIssueModel.countDocuments({
          severity: "CRITICAL",
          status: { $in: ["OPEN", "ACKNOWLEDGED", "INVESTIGATING"] },
        }),
        ChangeRequestModel.countDocuments({ status: "PENDING_APPROVAL" }),
        EngineeringTaskModel.find().sort({ updatedAt: -1 }).limit(10).lean(),
      ]);

    const now = new Date();
    sendSuccess(res, {
      monitoringSource: "internal_backend_telemetry",
      lastUpdated: now.toISOString(),
      isStale: false,
      health: {
        backend: "healthy",
        database: dbReady ? "connected" : "disconnected",
        uptimeSeconds: Math.round(process.uptime()),
      },
      latestDeployment: latestRelease,
      openIssues,
      criticalIssues,
      pendingChangeRequests,
      recentActivity: recentTasks,
    });
  } catch (err) {
    next(err);
  }
});

developerRouter.get("/projects", async (_req, res, next) => {
  try {
    const projects = await DeveloperProjectModel.find().sort({ updatedAt: -1 }).lean();
    sendSuccess(res, projects);
  } catch (err) {
    next(err);
  }
});

developerRouter.post(
  "/projects",
  requirePermission("eng.releases.manage"),
  validate(createProjectSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const body = req.body;
      const created = await DeveloperProjectModel.create({
        ...body,
        ownerId: authUser.userId,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
        targetDate: body.targetDate ? new Date(body.targetDate) : undefined,
      });
      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

developerRouter.get("/tasks", async (req, res, next) => {
  try {
    const authUser = res.locals.authUser as AuthUser;
    const isSenior = hasPermission(authUser.role, "eng.releases.manage", authUser.permissions);
    const filter: Record<string, unknown> = {};
    if (!isSenior) {
      filter.assigneeId = authUser.userId;
    } else if (typeof req.query.assigneeId === "string" && req.query.assigneeId.trim()) {
      filter.assigneeId = req.query.assigneeId.trim();
    }
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      filter.status = req.query.status.trim().toUpperCase();
    }

    const tasks = await EngineeringTaskModel.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
    sendSuccess(res, tasks);
  } catch (err) {
    next(err);
  }
});

developerRouter.post(
  "/tasks",
  requirePermission("eng.releases.manage"),
  validate(createTaskSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const body = req.body;
      const created = await EngineeringTaskModel.create({
        ...body,
        projectId: body.projectId ? new mongoose.Types.ObjectId(body.projectId) : undefined,
        dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
        reporterId: authUser.userId,
      });
      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

developerRouter.patch("/tasks/:id", validate(updateTaskSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new ApiError(400, "INVALID_TASK_ID", "Invalid task ID.");
    }
    const authUser = res.locals.authUser as AuthUser;
    const isSenior = hasPermission(authUser.role, "eng.releases.manage", authUser.permissions);

    const existing = await EngineeringTaskModel.findById(req.params.id).lean<IEngineeringTask | null>();
    if (!existing) {
      throw new ApiError(404, "TASK_NOT_FOUND", "Engineering task not found.");
    }

    if (!isSenior && existing.assigneeId !== authUser.userId) {
      throw new ApiError(403, "FORBIDDEN", "Developers may only update tasks assigned to them.");
    }
    if (!isSenior && req.body.assigneeId !== undefined) {
      throw new ApiError(403, "FORBIDDEN", "Only senior developers can reassign tasks.");
    }

    const updated = await EngineeringTaskModel.findByIdAndUpdate(
      existing._id,
      { $set: req.body },
      { new: true, runValidators: true },
    ).lean<IEngineeringTask | null>();

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

developerRouter.get("/issues", requirePermission("eng.logs.read"), async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      filter.status = req.query.status.trim().toUpperCase();
    }
    if (typeof req.query.severity === "string" && req.query.severity.trim()) {
      filter.severity = req.query.severity.trim().toUpperCase();
    }
    const issues = await TechnicalIssueModel.find(filter).sort({ lastSeenAt: -1 }).limit(100).lean();
    sendSuccess(res, issues);
  } catch (err) {
    next(err);
  }
});

developerRouter.patch(
  "/issues/:id",
  requirePermission("eng.logs.read"),
  validate(updateIssueSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ApiError(400, "INVALID_ISSUE_ID", "Invalid issue ID.");
      }
      const existing = await TechnicalIssueModel.findById(req.params.id).lean<ITechnicalIssue | null>();
      if (!existing) {
        throw new ApiError(404, "ISSUE_NOT_FOUND", "Technical issue not found.");
      }
      const updated = await TechnicalIssueModel.findByIdAndUpdate(
        existing._id,
        { $set: req.body },
        { new: true, runValidators: true },
      ).lean<ITechnicalIssue | null>();
      sendSuccess(res, updated);
    } catch (err) {
      next(err);
    }
  },
);

developerRouter.get("/api-metrics", requirePermission("eng.metrics.read"), async (req, res, next) => {
  try {
    const filters = {
      date: typeof req.query.date === "string" ? req.query.date : null,
      method: typeof req.query.method === "string" ? req.query.method.toUpperCase() : null,
      endpoint: typeof req.query.endpoint === "string" ? req.query.endpoint : null,
      service: typeof req.query.service === "string" ? req.query.service : "backend-api",
      status: typeof req.query.status === "string" ? Number(req.query.status) : null,
    };

    sendSuccess(res, {
      monitoringSource: "in_memory_ring_buffer",
      lastUpdated: new Date().toISOString(),
      filters,
      series: getApiMetricsSnapshot(filters),
    });
  } catch (err) {
    next(err);
  }
});

developerRouter.get("/logs", requirePermission("eng.logs.read"), async (req, res, next) => {
  try {
    const level = typeof req.query.level === "string" ? req.query.level.toUpperCase() : undefined;
    const requestId = typeof req.query.requestId === "string" ? req.query.requestId.trim() : undefined;
    const filter: Record<string, unknown> = {};
    if (requestId) filter.requestIds = requestId;
    if (level && ["ERROR", "FATAL"].includes(level)) {
      filter.severity = { $in: ["CRITICAL", "HIGH"] };
    }

    const matchingIssues = await TechnicalIssueModel.find(filter)
      .sort({ lastSeenAt: -1 })
      .limit(50)
      .lean();

    const sanitizedLogs = matchingIssues.map((issue) =>
      redactSensitiveData({
        level: issue.severity === "CRITICAL" ? "FATAL" : issue.severity === "HIGH" ? "ERROR" : "WARN",
        service: issue.service,
        message: issue.title,
        requestIds: issue.requestIds,
        timestamp: issue.lastSeenAt,
        releaseRef: issue.releaseRef,
      }),
    );

    sendSuccess(res, {
      monitoringSource: "sanitized_issue_log_index",
      lastUpdated: new Date().toISOString(),
      filters: { level: level ?? null, requestId: requestId ?? null },
      entries: sanitizedLogs,
    });
  } catch (err) {
    next(err);
  }
});

developerRouter.get("/deployments", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.environment === "string") {
      filter.environment = req.query.environment;
    }
    const deployments = await ReleaseModel.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    sendSuccess(res, deployments);
  } catch (err) {
    next(err);
  }
});

developerRouter.get("/releases", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.environment === "string") {
      filter.environment = req.query.environment;
    }
    const releases = await ReleaseModel.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    sendSuccess(res, releases);
  } catch (err) {
    next(err);
  }
});

developerRouter.post(
  "/releases",
  validate(createReleaseSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const body = req.body as {
        version: string;
        environment: "development" | "staging" | "production";
        branch: string;
        commitSha: string;
        changelog?: string;
        features: string[];
        fixes: string[];
        knownIssues: string[];
        testEvidence?: string;
        rollbackRef?: string;
        changeRequestId?: string;
      };

      const isSenior = hasPermission(authUser.role, "eng.releases.manage", authUser.permissions);
      if (body.environment === "production") {
        if (!isSenior) {
          throw new ApiError(
            403,
            "PRODUCTION_APPROVAL_REQUIRED",
            "Production releases require senior_dev role and an approved change request.",
          );
        }
        if (!body.changeRequestId) {
          throw new ApiError(
            403,
            "PRODUCTION_APPROVAL_REQUIRED",
            "Production releases require an approved changeRequestId.",
          );
        }
        const cr = await ChangeRequestModel.findById(body.changeRequestId).lean<IChangeRequest | null>();
        if (!cr || cr.status !== "APPROVED") {
          throw new ApiError(
            403,
            "PRODUCTION_APPROVAL_REQUIRED",
            "Referenced change request is missing or not APPROVED.",
          );
        }
      } else if (!isSenior && body.environment === "staging") {
        throw new ApiError(403, "FORBIDDEN", "Staging releases require eng.releases.manage permission.");
      }

      const created = await ReleaseModel.create({
        version: body.version,
        environment: body.environment,
        branch: body.branch,
        commitSha: body.commitSha,
        changelog: body.changelog,
        features: body.features,
        fixes: body.fixes,
        knownIssues: body.knownIssues,
        testEvidence: body.testEvidence,
        rollbackRef: body.rollbackRef,
        initiatorId: authUser.userId,
        approverId: body.environment === "production" ? authUser.userId : undefined,
        deployStatus: body.environment === "production" ? "approved" : "pending",
      });

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: `release.${body.environment}.created`,
        resource: `release:${created._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: {
          version: created.version,
          environment: created.environment,
          branch: created.branch,
          commitSha: created.commitSha,
        },
      });

      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

developerRouter.post(
  "/change-requests",
  validate(createChangeRequestSchema),
  async (req, res, next) => {
    try {
      const authUser = res.locals.authUser as AuthUser;
      const created = await ChangeRequestModel.create({
        ...req.body,
        requesterId: authUser.userId,
        status: "PENDING_APPROVAL",
      });

      await logAuditEvent({
        actor: authUser.userId,
        role: authUser.role,
        action: "change_request.created",
        resource: `changeRequest:${created._id}`,
        requestId: res.locals.requestId as string | undefined,
        changes: { key: created.key, riskLevel: created.riskLevel, affectedModules: created.affectedModules },
      });

      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);
