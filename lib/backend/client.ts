import "server-only";

/**
 * Server-only client for the existing GritGrid backend.
 * The base URL and any bearer credential stay on the server and are never
 * forwarded to the browser, logged, or returned in responses.
 */

export type BackendFailureCode =
  | "not_configured"
  | "not_found"
  | "unauthorized"
  | "forbidden"
  | "bad_request"
  | "unavailable"
  | "timeout"
  | "invalid_response";

export type BackendFailure = {
  code: BackendFailureCode;
  status: number | null;
  message: string;
};

export type BackendResult<T> =
  | { ok: true; data: T; status: number; latencyMs: number; endpoint: string }
  | { ok: false; error: BackendFailure; status: number | null; latencyMs: number; endpoint: string };

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  searchParams?: Record<string, string | string[] | undefined>;
  timeoutMs?: number;
  /** Skip the short-lived circuit breaker (used by live health checks). */
  fresh?: boolean;
  /** Forward these incoming cookies to the backend for session resolution. */
  forwardCookie?: string;
};

const DEFAULT_TIMEOUT_MS = 6000;
const BREAKER_TTL_MS = 60_000;

type BreakerEntry = { status: number; until: number };
const globalStore = globalThis as unknown as { __ggBreaker?: Map<string, BreakerEntry> };

function breaker(): Map<string, BreakerEntry> {
  if (!globalStore.__ggBreaker) globalStore.__ggBreaker = new Map();
  return globalStore.__ggBreaker;
}

export function getApiBaseUrl(): string | null {
  const raw = process.env.GRITGRID_API_BASE_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}

/** Name of the optional server-only bearer token for backend-to-backend calls. */
export const BACKEND_TOKEN_ENV = "GRITGRID_API_BEARER_TOKEN";

function buildUrl(base: string, path: string, searchParams?: RequestOptions["searchParams"]): string {
  const url = new URL(`${base}${path.startsWith("/") ? path : `/${path}`}`);
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (Array.isArray(value)) {
        for (const v of value) if (v) url.searchParams.append(key, v);
      } else if (value) {
        url.searchParams.set(key, value);
      }
    }
  }
  return url.toString();
}

function classifyStatus(status: number): BackendFailureCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status >= 400 && status < 500) return "bad_request";
  return "unavailable";
}

export async function backendRequest<T>(path: string, options: RequestOptions = {}): Promise<BackendResult<T>> {
  const startedAt = Date.now();
  const base = getApiBaseUrl();
  if (!base) {
    return {
      ok: false,
      endpoint: path,
      status: null,
      latencyMs: 0,
      error: {
        code: "not_configured",
        status: null,
        message: "GRITGRID_API_BASE_URL is not configured on the server.",
      },
    };
  }

  const method = options.method ?? "GET";
  const cacheKey = `${method} ${path}`;
  if (method === "GET" && !options.fresh) {
    const entry = breaker().get(cacheKey);
    if (entry && entry.until > Date.now()) {
      return {
        ok: false,
        endpoint: path,
        status: entry.status,
        latencyMs: 0,
        error: {
          code: classifyStatus(entry.status),
          status: entry.status,
          message: "Backend endpoint is not available on this server (recent probe failed).",
        },
      };
    }
  }

  const headers: Record<string, string> = { accept: "application/json" };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  const bearer = process.env[BACKEND_TOKEN_ENV]?.trim();
  if (bearer) headers.authorization = `Bearer ${bearer}`;
  if (options.forwardCookie) headers.cookie = options.forwardCookie;

  try {
    const res = await fetch(buildUrl(base, path, options.searchParams), {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
    const latencyMs = Date.now() - startedAt;
    const status = res.status;

    if (!res.ok) {
      if (method === "GET" && (status === 404 || status === 405)) {
        breaker().set(cacheKey, { status, until: Date.now() + BREAKER_TTL_MS });
      }
      return {
        ok: false,
        endpoint: path,
        status,
        latencyMs,
        error: {
          code: classifyStatus(status),
          status,
          message: `Backend responded with HTTP ${status}.`,
        },
      };
    }

    const text = await res.text();
    if (!text) {
      return { ok: false, endpoint: path, status, latencyMs, error: { code: "invalid_response", status, message: "Empty response body." } };
    }
    try {
      const data = JSON.parse(text) as T;
      return { ok: true, data, status, latencyMs, endpoint: path };
    } catch {
      return { ok: false, endpoint: path, status, latencyMs, error: { code: "invalid_response", status, message: "Response was not valid JSON." } };
    }
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const isTimeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return {
      ok: false,
      endpoint: path,
      status: null,
      latencyMs,
      error: {
        code: isTimeout ? "timeout" : "unavailable",
        status: null,
        message: isTimeout ? "Backend request timed out." : "Backend could not be reached.",
      },
    };
  }
}

export function describeFailure(failure: BackendFailure): string {
  switch (failure.code) {
    case "not_configured":
      return "Backend base URL is not configured on the server.";
    case "not_found":
      return "This backend endpoint is not available yet.";
    case "unauthorized":
      return "The backend rejected the server credential.";
    case "forbidden":
      return "The backend denied access to this resource.";
    case "timeout":
      return "The backend did not respond in time.";
    case "invalid_response":
      return "The backend returned an unexpected response.";
    case "bad_request":
      return "The backend rejected the request.";
    default:
      return "The backend is currently unreachable.";
  }
}
