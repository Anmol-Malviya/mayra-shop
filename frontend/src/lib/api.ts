import type {
  ApiResponse,
  Banner,
  Category,
  Collection,
  ContentPage,
  PaginationMeta,
  Product,
} from "./types";

export function resolveApiBase(
  configuredValue = process.env.NEXT_PUBLIC_API_BASE_URL,
  nodeEnv = process.env.NODE_ENV,
): string {
  const configured = configuredValue?.trim();
  if (configured) {
    let parsed: URL;
    try {
      parsed = new URL(configured);
    } catch {
      throw new Error(`Invalid NEXT_PUBLIC_API_BASE_URL: "${configured}" is not a valid URL.`);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error(`Invalid NEXT_PUBLIC_API_BASE_URL protocol: "${parsed.protocol}".`);
    }
    return configured.replace(/\/+$/, "");
  }
  if (nodeEnv === "production") {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is required in production. Refusing to fall back to localhost.",
    );
  }
  return "http://localhost:5000/api/v1";
}

function getApiBase(): string {
  return resolveApiBase();
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
  ? resolveApiBase()
  : process.env.NODE_ENV === "production"
    ? ""
    : "http://localhost:5000/api/v1";

export interface ApiFetchResult<T> {
  data: T;
  error?: string;
  status?: number;
}

export async function fetchProducts(params: Record<string, string> = {}): Promise<Product[]> {
  const result = await fetchProductsWithMeta(params);
  return result.items;
}

export async function fetchProductsWithMeta(
  params: Record<string, string> = {},
): Promise<{ items: Product[]; meta: PaginationMeta }> {
  try {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/products${query ? `?${query}` : ""}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return { items: [], meta: { page: 1, limit: 12, total: 0, totalPages: 0 } };
    }
    const json = (await res.json()) as ApiResponse<Product[]>;
    return {
      items: json.success ? json.data : [],
      meta: json.meta ?? { page: 1, limit: 12, total: 0, totalPages: 0 },
    };
  } catch {
    return { items: [], meta: { page: 1, limit: 12, total: 0, totalPages: 0 } };
  }
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  try {
    const res = await fetch(`${API_BASE}/products/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<Product>;
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}

export async function fetchRelatedProducts(productId: string): Promise<Product[]> {
  try {
    const res = await fetch(`${API_BASE}/products/related/${encodeURIComponent(productId)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as ApiResponse<Product[]>;
    return json.success ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE}/categories`, { next: { revalidate: 900 } });
    if (!res.ok) return [];
    const json = (await res.json()) as ApiResponse<Category[]>;
    return json.success ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchCollections(): Promise<Collection[]> {
  try {
    const res = await fetch(`${API_BASE}/collections`, { cache: "no-store" });
    if (!res.ok) return [];
    const json = (await res.json()) as ApiResponse<Collection[]>;
    return json.success ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchNewArrivals(limit = 8): Promise<Product[]> {
  try {
    const res = await fetch(`${API_BASE}/products/new-arrivals?limit=${limit}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as ApiResponse<Product[]>;
    return json.success ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchBanners(placement?: string): Promise<Banner[]> {
  try {
    const query = placement ? `?placement=${encodeURIComponent(placement)}` : "";
    const res = await fetch(`${API_BASE}/banners${query}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as ApiResponse<Banner[]>;
    return json.success ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchContentPage(slug: string): Promise<ContentPage | null> {
  try {
    const res = await fetch(`${API_BASE}/pages/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<ContentPage>;
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}
