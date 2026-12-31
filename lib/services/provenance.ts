import type { BackendFailureCode } from "@/lib/backend/client";
import type { ProvenanceState } from "@/lib/services/types";

/**
 * Maps a normalised backend failure to the UI provenance state.
 * Pure function so it can be unit-tested without network access.
 */
export function stateFromFailureCode(
  code: BackendFailureCode,
  notFoundState: "not_connected" | "not_found" = "not_connected",
): ProvenanceState {
  switch (code) {
    case "not_found":
      return notFoundState;
    case "not_configured":
    case "not_implemented":
      return "not_connected";
    case "unauthorized":
      return "unauthenticated";
    case "forbidden":
      return "forbidden";
    default:
      return "error";
  }
}

export const PROVENANCE_LABEL: Record<ProvenanceState, string> = {
  live: "Live",
  preview: "Preview data",
  not_connected: "Not connected",
  unauthenticated: "Sign-in required",
  forbidden: "Locked",
  not_found: "Not found",
  error: "Backend error",
};

export function isFailureState(state: ProvenanceState): boolean {
  return state === "not_connected" || state === "unauthenticated" || state === "forbidden" || state === "not_found" || state === "error";
}

export function provenanceStateLabel(state: ProvenanceState): string {
  return PROVENANCE_LABEL[state] ?? "Preview data";
}

/** Chooses the most important non-live provenance state for aggregate badges. */
export function aggregateProvenance(states: ProvenanceState[]): ProvenanceState {
  if (states.length === 0) return "preview";
  if (states.every((state) => state === "live")) return "live";
  for (const candidate of ["forbidden", "unauthenticated", "error", "not_connected", "not_found", "preview"] as const) {
    if (states.includes(candidate)) return candidate;
  }
  return "preview";
}
