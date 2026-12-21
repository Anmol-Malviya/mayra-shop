import mongoose from "mongoose";
import { AuditLogModel, type IAuditLog } from "./auditLog.model.js";

const REDACTED_VALUE = "[REDACTED]";

const SENSITIVE_KEY_PATTERN =
  /pass(word|phrase)?|secret|token|authorization|cookie|api[-_]?key|signature|card[-_]?number|cvv|cvc|ssn|aadhaar|pan|otp|pin|private[-_]?key/i;

export function redactSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof mongoose.Types.ObjectId) {
    return value.toString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, depth + 1));
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = REDACTED_VALUE;
      } else {
        out[key] = redactSensitiveData(entry, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

export interface LogAuditEventInput {
  actor: string;
  role: string;
  action: string;
  resource: string;
  requestId?: string;
  changes?: Record<string, unknown>;
  reason?: string;
}

/**
 * Append-only audit log writer.
 * Intentionally exposes NO update or delete helpers—audit evidence cannot be altered or erased.
 */
export async function logAuditEvent(input: LogAuditEventInput): Promise<IAuditLog> {
  const redactedChanges = input.changes
    ? (redactSensitiveData(input.changes) as Record<string, unknown>)
    : undefined;

  return AuditLogModel.create({
    actor: input.actor,
    role: input.role,
    action: input.action,
    resource: input.resource,
    requestId: input.requestId,
    changes: redactedChanges,
    reason: input.reason,
  });
}
