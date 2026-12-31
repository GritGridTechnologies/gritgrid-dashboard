import "server-only";
import { normalizeBaseUrl } from "@/lib/backend/url";
import { policyForPath } from "@/lib/backend/policy";
import { redactString } from "@/lib/security/redact";

/**
 * Server-only client for the existing GritGrid backend.
 * The base URL and any bearer credential stay on the server and are never
 * forwarded to the browser, logged, or returned in responses.
 *
 * Guarantees:
 * - base URL is validated/normalised before use;
 * - every attempt has a timeout enforced with AbortController;
 * - only idempotent GETs are retried, bounded, with short backoff;
 * - each attempt carries a correlation (`x-request-id`) header;
 * - JSON responses are content-type checked and parsing guarded;
 * - errors are normalised to a safe code + message + retryable flag;
 * - failures are logged as structured JSON without bodies, cookies or tokens.
 */

export type BackendFailureCode =
  | "not_configured"
  | "not_found"
  | "not_implemented"
  | "unauthorized"
  | "forbidden"
  | "bad_request"
  | "conflict"
  | "rate_limited"
  | "unavailable"
  | "timeout"
  | "invalid_response";

export type BackendFailure = {
  code: BackendFailureCode;
  status: number | null;
  message: string;
  retryable: boolean;
};

export type BackendSuccess<T> = {
  ok: true;
  data: T;
  status: number;
  latencyMs: number;
  endpoint: string;
  requestId: string;
  attempts: number;
};

export type BackendError = {
  ok: false;
  error: BackendFailure;
  status: number | null;
  latencyMs: number;
  endpoint: string;
  requestId: string;
  attempts: number;
};

export type BackendResult<T> = BackendSuccess<T> | BackendError;

export type BackendMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type SearchParamValue = string | number | boolean | string[] | undefined;

export type BackendRequestOptions = {
  method?: BackendMethod;
  body?: unknown;
  searchParams?: Record<string, SearchParamValue>;
  timeoutMs?: number;
  /** Total retries for GET only (bounded to 2). Ignored for mutations. */
  retries?: number;
  retryDelayMs?: number;
  /** Skip the short-lived availability breaker (used by live health probes). */
  fresh?: boolean;
  /** Forward these incoming cookies to the backend for session resolution. */
  forwardCookie?: string;
  /** Correlation ID; generated when omitted and echoed on the result. */
  requestId?: string;
  /** Optional idempotency key forwarded for safe mutation deduplication. */
  idempotencyKey?: string;
};

export const BACKEND_TOKEN_ENV = "GRITGRID_API_BEARER_TOKEN";

const BREAKER_TTL_MS = 60_000;
const MAX_RETRIES = 2;
const MAX_BODY_CHARS = 2_000_000;

type BreakerEntry = { status: number; until: number };
type ProbeEntry = { status: number | null; ok: boolean; at: number };

type ClientGlobals = {
  __ggBreaker?: Map<string, BreakerEntry>;
  __ggProbe?: Map<string, ProbeEntry>;
};

const globalStore = globalThis as unknown as ClientGlobals;

function breaker(): Map<string, BreakerEntry> {
  if (!globalStore.__ggBreaker) globalStore.__ggBreaker = new Map();
  return globalStore.__ggBreaker;
}

function probes(): Map<string, ProbeEntry> {
  if (!globalStore.__ggProbe) globalStore.__ggProbe = new Map();
  return globalStore.__ggProbe;
}

export function getBackendBaseUrl(): { ok: true; url: string } | { ok: false; reason: string } {
  return normalizeBaseUrl(process.env.GRITGRID_API_BASE_URL);
}

export function getApiBaseUrl(): string | null {
  const result = getBackendBaseUrl();
  return result.ok ? result.url : null;
}

function buildUrl(base: string, path: string, searchParams?: Record<string, SearchParamValue>): string {
  const url = new URL(`${base}${path.startsWith("/") ? path : `/${path}`}`);
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (Array.isArray(value)) {
        for (const item of value) if (item) url.searchParams.append(key, item);
      } else if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function classifyStatus(status: number): BackendFailureCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 405 || status === 501) return "not_implemented";
  if (status === 409) return "conflict";
  if (status === 429) return "rate_limited";
  if (status >= 400 && status < 500) return "bad_request";
  return "unavailable";
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

function messageForCode(code: BackendFailureCode): string {
  switch (code) {
    case "not_configured":
      return "The backend base URL is not configured or invalid on the server.";
    case "not_found":
      return "This backend endpoint is not available.";
    case "not_implemented":
      return "This backend endpoint is not implemented yet.";
    case "unauthorized":
      return "The backend rejected authentication for this request.";
    case "forbidden":
      return "The backend denied access to this resource.";
    case "bad_request":
      return "The backend rejected the request.";
    case "conflict":
      return "The backend reported a conflict with the current state.";
    case "rate_limited":
      return "The backend rate limit was reached.";
    case "timeout":
      return "The backend did not respond in time.";
    case "invalid_response":
      return "The backend returned an unexpected response.";
    default:
      return "The backend is currently unreachable.";
  }
}

function safeLog(event: string, fields: Record<string, unknown>): void {
  try {
    const record: Record<string, unknown> = { scope: "gritgrid-backend", event, at: new Date().toISOString() };
    for (const [key, value] of Object.entries(fields)) {
      record[key] = typeof value === "string" ? redactString(value).slice(0, 300) : value;
    }
    const line = JSON.stringify(record);
    if (event === "request.failed") console.warn(line);
    else console.info(line);
  } catch {
    // Logging must never break a request.
  }
}

function normaliseBody(body: unknown, method: BackendMethod): string | undefined {
  if (method === "GET" || body === undefined) return undefined;
  return JSON.stringify(body);
}

type AttemptOutcome =
  | { kind: "response"; status: number; contentType: string; text: string; latencyMs: number }
  | { kind: "timeout"; latencyMs: number }
  | { kind: "network"; latencyMs: number };

async function timedFetch(url: string, init: RequestInit, timeoutMs: number): Promise<AttemptOutcome> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    return { kind: "response", status: res.status, contentType: res.headers.get("content-type") ?? "", text, latencyMs: Date.now() - startedAt };
  } catch (error) {
    const aborted = controller.signal.aborted || (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError"));
    if (aborted) return { kind: "timeout", latencyMs: Date.now() - startedAt };
    return { kind: "network", latencyMs: Date.now() - startedAt };
  } finally {
    clearTimeout(timer);
  }
}

export async function backendRequest<T>(path: string, options: BackendRequestOptions = {}): Promise<BackendResult<T>> {
  const startedAt = Date.now();
  const method: BackendMethod = options.method ?? "GET";
  const requestId = options.requestId ?? crypto.randomUUID();
  const policy = policyForPath(path);

  const baseResult = getBackendBaseUrl();
  if (!baseResult.ok) {
    return {
      ok: false,
      endpoint: path,
      status: null,
      latencyMs: 0,
      requestId,
      attempts: 0,
      error: { code: "not_configured", status: null, message: baseResult.reason, retryable: false },
    };
  }

  const cacheKey = `${method} ${path}`;
  if (method === "GET" && !options.fresh) {
    const entry = breaker().get(cacheKey);
    if (entry && entry.until > Date.now()) {
      const code = classifyStatus(entry.status);
      return {
        ok: false,
        endpoint: path,
        status: entry.status,
        latencyMs: 0,
        requestId,
        attempts: 0,
        error: {
          code,
          status: entry.status,
          message: "Backend endpoint is not available on this server (recent probe failed).",
          retryable: false,
        },
      };
    }
  }

  const headers: Record<string, string> = {
    accept: "application/json",
    "x-request-id": requestId,
  };
  const serialisedBody = normaliseBody(options.body, method);
  if (serialisedBody !== undefined) headers["content-type"] = "application/json";
  if (options.idempotencyKey) headers["idempotency-key"] = options.idempotencyKey;
  const bearer = process.env[BACKEND_TOKEN_ENV]?.trim();
  if (bearer) headers.authorization = `Bearer ${bearer}`;
  if (options.forwardCookie) headers.cookie = options.forwardCookie;

  const timeoutMs = Math.min(Math.max(options.timeoutMs ?? policy.timeoutMs, 250), 60_000);
  const maxRetries = method === "GET" ? Math.min(Math.max(options.retries ?? policy.getRetries, 0), MAX_RETRIES) : 0;
  const retryDelayMs = Math.max(options.retryDelayMs ?? 150, 0);
  const url = buildUrl(baseResult.url, path, options.searchParams);

  let attempts = 0;
  let lastError: BackendFailure | null = null;
  let lastStatus: number | null = null;

  while (attempts <= maxRetries) {
    attempts += 1;
    const outcome = await timedFetch(url, { method, headers, body: serialisedBody, cache: "no-store", redirect: "manual" }, timeoutMs);

    const shouldRetry =
      attempts <= maxRetries &&
      (outcome.kind === "timeout" ||
        outcome.kind === "network" ||
        (outcome.kind === "response" && isRetryableStatus(outcome.status)));

    if (shouldRetry) {
      if (retryDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, retryDelayMs * attempts));
      continue;
    }

    if (outcome.kind === "timeout" || outcome.kind === "network") {
      const code = outcome.kind === "timeout" ? "timeout" : "unavailable";
      lastError = { code, status: null, message: messageForCode(code), retryable: true };
      lastStatus = null;
      probes().set(path, { status: null, ok: false, at: Date.now() });
      safeLog("request.failed", { requestId, method, endpoint: path, code, status: null, latencyMs: outcome.latencyMs, attempts });
      break;
    }

    lastStatus = outcome.status;

    if (outcome.status < 200 || outcome.status >= 300) {
      const code = classifyStatus(outcome.status);
      lastError = {
        code,
        status: outcome.status,
        message:
          code === "not_found" || code === "not_implemented"
            ? `${messageForCode(code)} (HTTP ${outcome.status})`
            : messageForCode(code),
        retryable: isRetryableStatus(outcome.status),
      };
      probes().set(path, { status: outcome.status, ok: false, at: Date.now() });
      if (method === "GET" && (outcome.status === 404 || outcome.status === 405 || outcome.status === 501)) {
        breaker().set(cacheKey, { status: outcome.status, until: Date.now() + BREAKER_TTL_MS });
      }
      safeLog("request.failed", {
        requestId,
        method,
        endpoint: path,
        code,
        status: outcome.status,
        latencyMs: outcome.latencyMs,
        attempts,
      });
      break;
    }

    breaker().delete(cacheKey);

    if (outcome.status === 204 && outcome.text.length === 0) {
      probes().set(path, { status: outcome.status, ok: true, at: Date.now() });
      if (method !== "GET") {
        safeLog("request.completed", { requestId, method, endpoint: path, status: outcome.status, latencyMs: outcome.latencyMs, attempts });
      }
      return {
        ok: true,
        data: null as T,
        status: outcome.status,
        latencyMs: Date.now() - startedAt,
        endpoint: path,
        requestId,
        attempts,
      };
    }

    const isJson = /application\/(?:[\w.+-]+\+)?json/i.test(outcome.contentType);
    if (!isJson || outcome.text.length > MAX_BODY_CHARS) {
      lastError = { code: "invalid_response", status: outcome.status, message: messageForCode("invalid_response"), retryable: false };
      probes().set(path, { status: outcome.status, ok: false, at: Date.now() });
      safeLog("request.failed", { requestId, method, endpoint: path, code: "invalid_response", status: outcome.status, latencyMs: outcome.latencyMs, attempts, reason: "content-type-or-size" });
      break;
    }

    if (!outcome.text.trim()) {
      lastError = { code: "invalid_response", status: outcome.status, message: "Empty response body.", retryable: false };
      probes().set(path, { status: outcome.status, ok: false, at: Date.now() });
      safeLog("request.failed", { requestId, method, endpoint: path, code: "invalid_response", status: outcome.status, latencyMs: outcome.latencyMs, attempts, reason: "empty-body" });
      break;
    }

    try {
      const data = JSON.parse(outcome.text) as T;
      probes().set(path, { status: outcome.status, ok: true, at: Date.now() });
      if (method !== "GET") {
        safeLog("request.completed", { requestId, method, endpoint: path, status: outcome.status, latencyMs: outcome.latencyMs, attempts });
      }
      return {
        ok: true,
        data,
        status: outcome.status,
        latencyMs: Date.now() - startedAt,
        endpoint: path,
        requestId,
        attempts,
      };
    } catch {
      lastError = { code: "invalid_response", status: outcome.status, message: "Response was not valid JSON.", retryable: false };
      probes().set(path, { status: outcome.status, ok: false, at: Date.now() });
      safeLog("request.failed", { requestId, method, endpoint: path, code: "invalid_response", status: outcome.status, latencyMs: outcome.latencyMs, attempts, reason: "json-parse" });
      break;
    }
  }

  return {
    ok: false,
    endpoint: path,
    status: lastStatus,
    latencyMs: Date.now() - startedAt,
    requestId,
    attempts,
    error: lastError ?? { code: "unavailable", status: lastStatus, message: messageForCode("unavailable"), retryable: true },
  };
}

/**
 * Availability check used before dispatching irreversible actions such as a
 * WhatsApp send: the resource endpoint must have answered a real GET with a
 * valid 2xx JSON response before the matching mutation is allowed.
 */
export async function probeEndpointAvailability(path: string, requestId?: string): Promise<{
  available: boolean;
  status: number | null;
  reason: string;
  requestId: string;
  checkedAt: string;
}> {
  const res = await backendRequest<unknown>(path, { fresh: true, retries: 0, requestId });
  return {
    available: res.ok,
    status: res.status,
    reason: res.ok ? "Endpoint verified live." : describeFailure(res.error),
    requestId: res.requestId,
    checkedAt: new Date().toISOString(),
  };
}

export function isEndpointKnownUnavailable(path: string): boolean {
  const probe = probes().get(path);
  if (!probe) return false;
  if (Date.now() - probe.at > BREAKER_TTL_MS) return false;
  return !probe.ok && (probe.status === 404 || probe.status === 405 || probe.status === 501);
}

export function describeFailure(failure: BackendFailure): string {
  switch (failure.code) {
    case "not_configured":
      return failure.message || "Backend base URL is not configured on the server.";
    case "not_found":
      return "This backend endpoint is not available yet.";
    case "not_implemented":
      return "This backend endpoint is not implemented yet.";
    case "unauthorized":
      return "The backend rejected authentication for this request.";
    case "forbidden":
      return "The backend denied access to this resource.";
    case "timeout":
      return "The backend did not respond in time.";
    case "invalid_response":
      return "The backend returned an unexpected response.";
    case "rate_limited":
      return "The backend rate limit was reached. Try again shortly.";
    case "conflict":
      return "The backend reported a conflict with the current state.";
    case "bad_request":
      return "The backend rejected the request.";
    default:
      return "The backend is currently unreachable.";
  }
}
