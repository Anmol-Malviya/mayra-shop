"use client";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";
const GUEST_CART_KEY = "mayra_guest_cart_id";

export function getOrCreateGuestCartId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(GUEST_CART_KEY);
  if (!id || !/^[a-zA-Z0-9_-]{8,128}$/.test(id)) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(GUEST_CART_KEY, id);
  }
  return id;
}

export interface ClientApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export async function clientApi<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    includeGuestCart?: boolean;
    headers?: Record<string, string>;
  } = {},
): Promise<ClientApiResult<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers ?? {}),
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.includeGuestCart !== false) {
    const guestId = getOrCreateGuestCartId();
    if (guestId) headers["x-guest-cart-id"] = guestId;
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const json = (await res.json().catch(() => null)) as
      | {
          success?: boolean;
          data?: T;
          error?: { message?: string; details?: Array<{ path?: (string | number)[]; message?: string }> };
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
    return { ok: true, status: res.status, data: json.data };
  } catch {
    return {
      ok: false,
      status: 0,
      error: "Unable to reach the MAYRA API server. Ensure backend is running.",
    };
  }
}
