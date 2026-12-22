"use client";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  meta?: PaginationMeta & Record<string, unknown>;
  error?: string;
}

export function generateIdempotencyKey(prefix = "adm"): string {
  const bytes = new Uint8Array(10);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${Date.now()}_${hex}`;
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.set(k, String(v).trim());
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export async function adminApi<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    idempotencyKey?: string;
    headers?: Record<string, string>;
  } = {},
): Promise<AdminApiResult<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers ?? {}),
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as
      | {
          success?: boolean;
          data?: T;
          meta?: PaginationMeta & Record<string, unknown>;
          error?: {
            code?: string;
            message?: string;
            details?: Array<{ path?: (string | number)[]; message?: string }>;
          };
        }
      | null;

    if (!res.ok || !json?.success) {
      const firstDetail = json?.error?.details?.[0];
      const detailText = firstDetail?.message
        ? ` (${firstDetail.path?.filter((p) => p !== "body").join(".") || "field"}: ${firstDetail.message})`
        : "";
      return {
        ok: false,
        status: res.status,
        error: `${json?.error?.message ?? `Request failed (${res.status})`}${detailText}`,
      };
    }

    return { ok: true, status: res.status, data: json.data, meta: json.meta };
  } catch {
    return {
      ok: false,
      status: 0,
      error: "Unable to reach the MAYRA API server. Ensure the backend is running.",
    };
  }
}

export function formatInr(amount: number | undefined | null): string {
  const n = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function formatMinorInr(amountMinor: number | undefined | null): string {
  const n = typeof amountMinor === "number" && Number.isFinite(amountMinor) ? amountMinor / 100 : 0;
  return formatInr(n);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
