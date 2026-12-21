import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { requireAuth, type AuthUser } from "../../middleware/auth.js";
import { hasPermission } from "../../middleware/rbac.js";
import { ApiError } from "../../utils/ApiError.js";
import { sendSuccess } from "../../utils/response.js";
import { AuditLogModel } from "./auditLog.model.js";

export const adminAuditRouter = Router();

const listAuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  actor: z.string().trim().max(120).optional(),
  action: z.string().trim().max(120).optional(),
  resource: z.string().trim().max(200).optional(),
  requestId: z.string().trim().max(128).optional(),
  from: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  to: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
});

function requireAuditReadPermission(_req: Request, res: Response, next: NextFunction): void {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser) {
    next(new ApiError(401, "UNAUTHORIZED", "Authentication required."));
    return;
  }
  const allowed = hasPermission(authUser.role, "security.audit.read", authUser.permissions);
  if (!allowed) {
    next(new ApiError(403, "FORBIDDEN", "You do not have permission to read audit logs."));
    return;
  }
  next();
}

// Read-only router: intentionally exposes NO POST, PATCH, or DELETE routes.
adminAuditRouter.use(requireAuth, requireAuditReadPermission);

adminAuditRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listAuditQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const { page, limit, actor, action, resource, requestId, from, to } = parsed.data;
    const filter: Record<string, unknown> = {};
    if (actor) filter.actor = actor;
    if (action) filter.action = action;
    if (resource) filter.resource = resource;
    if (requestId) filter.requestId = requestId;
    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range.$gte = new Date(from);
      if (to) range.$lte = new Date(to);
      filter.createdAt = range;
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      AuditLogModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLogModel.countDocuments(filter),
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
