export type DataSource = "live" | "preview";

/**
 * Truthful provenance states carried by every module read.
 * - live: validated backend data for an authenticated, permitted reader
 * - not_connected: backend endpoint is missing / not configured / 501
 * - unauthenticated: no verified session (or backend returned 401)
 * - forbidden: role lacks the read capability (or backend returned 403)
 * - not_found: the specific record does not exist
 * - error: backend error / timeout / contract mismatch
 * - preview: static preview dataset shown without a backend explanation
 */
export type ProvenanceState =
  | "live"
  | "preview"
  | "not_connected"
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "error";

export type Sourced<T> = {
  state: ProvenanceState;
  source: DataSource;
  data: T;
  /** Expected backend endpoint (never a secret or base URL). */
  endpoint: string;
  checkedAt: string;
  status: number | null;
  requestId?: string;
  /** Human-readable explanation of why sample data is shown (never contains secrets). */
  reason?: string;
  /** Non-fatal data quality warning (e.g. partial records dropped). */
  warning?: string;
  /** True whenever `data` is the local sample dataset rather than backend data. */
  isSample: boolean;
};

export function liveSourced<T>(
  data: T,
  meta: { endpoint: string; checkedAt: string; status: number | null; requestId?: string; warning?: string },
): Sourced<T> {
  return {
    state: "live",
    source: "live",
    data,
    endpoint: meta.endpoint,
    checkedAt: meta.checkedAt,
    status: meta.status,
    requestId: meta.requestId,
    warning: meta.warning,
    isSample: false,
  };
}

export function sampleSourced<T>(input: {
  data: T;
  state: ProvenanceState;
  reason: string;
  endpoint: string;
  checkedAt: string;
  status: number | null;
  requestId?: string;
  warning?: string;
}): Sourced<T> {
  return {
    state: input.state,
    source: "preview",
    data: input.data,
    endpoint: input.endpoint,
    checkedAt: input.checkedAt,
    status: input.status,
    requestId: input.requestId,
    reason: input.reason,
    warning: input.warning,
    isSample: true,
  };
}

/** Kept for local/derived results (health, integrations) that are not samples. */
export function liveResult<T>(data: T, checkedAt: string, endpoint = ""): Sourced<T> {
  return {
    state: "live",
    source: "live",
    data,
    endpoint,
    checkedAt,
    status: 200,
    isSample: false,
  };
}

export function previewResult<T>(data: T, reason: string, checkedAt: string, endpoint = ""): Sourced<T> {
  return {
    state: "not_connected",
    source: "preview",
    data,
    endpoint,
    checkedAt,
    status: null,
    reason,
    isSample: true,
  };
}
