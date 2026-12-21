import crypto from "node:crypto";
import mongoose from "mongoose";
import { logger } from "../../config/logger.js";
import { redactSensitiveData } from "../audit/audit.service.js";
import {
  SecurityEventModel,
  type SecurityEventCategory,
  type SecurityEventSeverity,
} from "./securityEvent.model.js";

export interface RecordSecurityEventInput {
  category: SecurityEventCategory;
  severity?: SecurityEventSeverity;
  service?: string;
  actorId?: string;
  requestId?: string;
  resource?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Fire-and-forget security event recorder.
 * Never throws and never blocks authentication/authorization error flows.
 * Intentionally exposes NO update or delete helpers.
 */
export function recordSecurityEvent(input: RecordSecurityEventInput): void {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  const eventKey = `SEC-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const sanitizedMetadata = input.metadata
    ? (redactSensitiveData(input.metadata) as Record<string, unknown>)
    : undefined;

  SecurityEventModel.create({
    eventKey,
    category: input.category,
    severity: input.severity ?? "MEDIUM",
    service: input.service ?? "backend-api",
    actorId: input.actorId,
    requestId: input.requestId,
    resource: input.resource,
    metadata: sanitizedMetadata,
    reviewState: "OPEN",
  }).catch((err: unknown) => {
    logger.warn({ err, category: input.category, eventKey }, "Failed to persist security event");
  });
}
