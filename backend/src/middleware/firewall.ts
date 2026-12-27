import type { NextFunction, Request, Response } from "express";
import { recordSecurityEvent } from "../modules/security/security.service.js";

const BLOCKED_PATH_PATTERNS = [
  /\/\.(env|git|htaccess|htpasswd|aws|ssh)/i,
  /\/(wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|pma|adminer)/i,
  /\.(php|asp|aspx|jsp|cgi)$/i,
  /\.\.\//,
];

const BLOCKED_UA_PATTERNS = [
  /\b(sqlmap|nikto|nmap|masscan|acunetix|nessus|openvas|dirbuster|gobuster|wfuzz)\b/i,
];

const NOSQL_OPERATOR_KEYS = new Set([
  "$where",
  "$ne",
  "$gt",
  "$gte",
  "$lt",
  "$lte",
  "$regex",
  "$expr",
  "$function",
]);

function getBlockedIps(): Set<string> {
  const raw = process.env.FIREWALL_BLOCKED_IPS ?? "";
  return new Set(
    raw
      .split(",")
      .map((ip) => ip.trim())
      .filter(Boolean),
  );
}

function hasUnsafeKey(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeKey(item));
  }
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (NOSQL_OPERATOR_KEYS.has(key) || key === "__proto__" || key === "constructor") {
      return true;
    }
    if (hasUnsafeKey(nested)) {
      return true;
    }
  }
  return false;
}

function blockRequest(req: Request, res: Response, reason: string, status = 403) {
  recordSecurityEvent({
    category: "unauthorized_request",
    severity: "HIGH",
    requestId: res.locals.requestId as string | undefined,
    resource: `firewall:${reason}:${req.originalUrl}`,
  });
  res.status(status).json({
    success: false,
    error: {
      code: "FIREWALL_BLOCKED",
      message: "Request blocked by security policy.",
      details: [],
    },
  });
}

/**
 * Lightweight application-level WAF / firewall middleware.
 * Blocks explicitly denylisted IPs, known scanner user-agents,
 * common probe paths, and dangerous NoSQL/prototype-pollution keys.
 */
export function firewallMiddleware(req: Request, res: Response, next: NextFunction) {
  const blockedIps = getBlockedIps();
  const clientIp = req.ip || req.socket.remoteAddress || "";
  if (clientIp && blockedIps.has(clientIp)) {
    blockRequest(req, res, "ip_blocked");
    return;
  }

  const ua = req.get("user-agent") ?? "";
  if (BLOCKED_UA_PATTERNS.some((pattern) => pattern.test(ua))) {
    blockRequest(req, res, "scanner_ua");
    return;
  }

  const pathToCheck = decodeURIComponent(req.path || "");
  if (BLOCKED_PATH_PATTERNS.some((pattern) => pattern.test(pathToCheck))) {
    blockRequest(req, res, "probe_path");
    return;
  }

  if (hasUnsafeKey(req.query)) {
    blockRequest(req, res, "unsafe_query", 400);
    return;
  }

  next();
}

/**
 * Payload guard to run AFTER body parsers (express.json).
 * Blocks dangerous NoSQL operator and prototype-pollution keys in req.body.
 */
export function firewallPayloadGuard(req: Request, res: Response, next: NextFunction) {
  if (hasUnsafeKey(req.body)) {
    blockRequest(req, res, "unsafe_payload", 400);
    return;
  }
  next();
}
