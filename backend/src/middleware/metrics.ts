import type { Request, Response, NextFunction } from "express";

export interface ApiMetricSample {
  endpoint: string;
  method: string;
  status: number;
  latencyMs: number;
  requestId?: string;
  service: string;
  timestamp: string;
}

const MAX_BUFFER_SIZE = 1000;
const ringBuffer: ApiMetricSample[] = [];
let writeIndex = 0;
let filled = false;

export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startedAt = process.hrtime.bigint();

  res.once("finish", () => {
    const elapsedNs = process.hrtime.bigint() - startedAt;
    const latencyMs = Math.round(Number(elapsedNs) / 1_000_000);
    const routePath = typeof req.route?.path === "string" ? req.route.path : undefined;
    const endpoint = routePath ? `${req.baseUrl || ""}${routePath}` : req.baseUrl || req.path || "unknown";

    const sample: ApiMetricSample = {
      endpoint,
      method: req.method,
      status: res.statusCode,
      latencyMs: Math.max(0, latencyMs),
      requestId: typeof res.locals.requestId === "string" ? res.locals.requestId : undefined,
      service: "backend-api",
      timestamp: new Date().toISOString(),
    };

    if (!filled) {
      ringBuffer.push(sample);
      if (ringBuffer.length >= MAX_BUFFER_SIZE) {
        filled = true;
        writeIndex = 0;
      }
    } else {
      ringBuffer[writeIndex] = sample;
      writeIndex = (writeIndex + 1) % MAX_BUFFER_SIZE;
    }
  });

  next();
}

export interface ApiMetricsFilter {
  method?: string | null;
  endpoint?: string | null;
  service?: string | null;
  status?: number | null;
}

export function getApiMetricsSnapshot(filters: ApiMetricsFilter = {}) {
  const filtered = ringBuffer.filter((entry) => {
    if (filters.method && entry.method !== filters.method.toUpperCase()) return false;
    if (filters.endpoint && !entry.endpoint.includes(filters.endpoint)) return false;
    if (filters.service && entry.service !== filters.service) return false;
    if (filters.status && entry.status !== filters.status) return false;
    return true;
  });

  const grouped = new Map<
    string,
    {
      endpoint: string;
      method: string;
      service: string;
      volume: number;
      errorCount: number;
      totalLatencyMs: number;
      lastStatus: number;
      lastSeenAt: string;
      recentRequestIds: string[];
    }
  >();

  for (const s of filtered) {
    const key = `${s.method}:${s.endpoint}`;
    const existing = grouped.get(key) ?? {
      endpoint: s.endpoint,
      method: s.method,
      service: s.service,
      volume: 0,
      errorCount: 0,
      totalLatencyMs: 0,
      lastStatus: s.status,
      lastSeenAt: s.timestamp,
      recentRequestIds: [],
    };
    existing.volume += 1;
    if (s.status >= 400) existing.errorCount += 1;
    existing.totalLatencyMs += s.latencyMs;
    if (s.timestamp >= existing.lastSeenAt) {
      existing.lastStatus = s.status;
      existing.lastSeenAt = s.timestamp;
    }
    if (s.requestId && existing.recentRequestIds.length < 10) {
      existing.recentRequestIds.push(s.requestId);
    }
    grouped.set(key, existing);
  }

  return [...grouped.values()].map((g) => ({
    endpoint: g.endpoint,
    method: g.method,
    service: g.service,
    volume: g.volume,
    avgLatencyMs: g.volume > 0 ? Math.round(g.totalLatencyMs / g.volume) : 0,
    errorRate: g.volume > 0 ? Number((g.errorCount / g.volume).toFixed(4)) : 0,
    lastStatus: g.lastStatus,
    lastSeenAt: g.lastSeenAt,
    recentRequestIds: g.recentRequestIds,
  }));
}
