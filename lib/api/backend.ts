import "server-only";

export type BackendErrorKind = "not_configured" | "timeout" | "network" | "http" | "malformed";

export interface BackendError {
  kind: BackendErrorKind;
  message: string;
  status?: number;
}

export type BackendResult<T> =
  | {
      ok: true;
      data: T;
      latencyMs: number;
      httpStatus: number;
      checkedAt: string;
    }
  | {
      ok: false;
      error: BackendError;
      latencyMs: number | null;
      httpStatus: number | null;
      checkedAt: string;
    };

export interface BackendHealthPayload {
  status: string;
  api: string;
  database: string;
}

export interface BackendServiceInfo {
  status: string;
  service: string;
  version: string;
}

const DEFAULT_TIMEOUT_MS = 6000;

function resolveBaseUrl(): string | null {
  const raw = process.env.GRITGRID_API_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isBackendHealthPayload(value: unknown): value is BackendHealthPayload {
  return (
    isRecord(value) &&
    typeof value.status === "string" &&
    typeof value.api === "string" &&
    typeof value.database === "string"
  );
}

export function isBackendServiceInfo(value: unknown): value is BackendServiceInfo {
  return (
    isRecord(value) &&
    typeof value.status === "string" &&
    typeof value.service === "string" &&
    typeof value.version === "string"
  );
}

/**
 * Server-only JSON fetch against the configured GritGrid backend.
 * Paths are fixed constants supplied by our own code — never user input.
 * Normalizes slow, malformed, unauthorized and failed responses into a typed result.
 */
export async function fetchBackendJson<T>(
  path: string,
  validate: (value: unknown) => value is T,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<BackendResult<T>> {
  const checkedAt = new Date().toISOString();
  const base = resolveBaseUrl();
  if (!base) {
    return {
      ok: false,
      error: {
        kind: "not_configured",
        message: "GRITGRID_API_BASE_URL is not configured on the server.",
      },
      latencyMs: null,
      httpStatus: null,
      checkedAt,
    };
  }

  const startedAt = Date.now();
  try {
    const res = await fetch(`${base}${path}`, {
      method: "GET",
      headers: { accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Date.now() - startedAt;

    if (!res.ok) {
      return {
        ok: false,
        error: {
          kind: "http",
          status: res.status,
          message:
            res.status === 401 || res.status === 403
              ? "Backend rejected the health request (unauthorized)."
              : `Backend responded with HTTP ${res.status}.`,
        },
        latencyMs,
        httpStatus: res.status,
        checkedAt,
      };
    }

    let payload: unknown;
    try {
      payload = await res.json();
    } catch {
      return {
        ok: false,
        error: { kind: "malformed", message: "Backend returned a non-JSON response." },
        latencyMs,
        httpStatus: res.status,
        checkedAt,
      };
    }

    if (!validate(payload)) {
      return {
        ok: false,
        error: { kind: "malformed", message: "Backend response shape did not match the expected contract." },
        latencyMs,
        httpStatus: res.status,
        checkedAt,
      };
    }

    return { ok: true, data: payload, latencyMs, httpStatus: res.status, checkedAt };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
      return {
        ok: false,
        error: { kind: "timeout", message: `Backend did not respond within ${timeoutMs} ms.` },
        latencyMs,
        httpStatus: null,
        checkedAt,
      };
    }
    return {
      ok: false,
      error: { kind: "network", message: "Backend could not be reached from the server." },
      latencyMs,
      httpStatus: null,
      checkedAt,
    };
  }
}

export function getBackendHealth() {
  return fetchBackendJson("/health", isBackendHealthPayload);
}

export function getBackendServiceInfo() {
  return fetchBackendJson("/", isBackendServiceInfo);
}
