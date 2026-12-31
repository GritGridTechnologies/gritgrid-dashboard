import "server-only";
import { backendRequest, describeFailure } from "@/lib/backend/client";
import { getSession } from "@/lib/auth/session";
import { can, CAPABILITY_LABELS, type Capability } from "@/lib/auth/permissions";
import type { ParseResult } from "@/lib/contracts/common";
import { liveSourced, sampleSourced, type Sourced } from "@/lib/services/types";
import { stateFromFailureCode } from "@/lib/services/provenance";

export type ReadModuleOptions<T> = {
  endpoint: string;
  /** Capability required to see live backend data for this module. */
  capability: Capability;
  contract: (raw: unknown) => ParseResult<T>;
  fallback: () => T;
  schemaNote: string;
  notFoundState?: "not_connected" | "not_found";
  searchParams?: Record<string, string | number | boolean | undefined>;
};

/**
 * Shared read pipeline for every module:
 * 1. Resolve the server-side session (fail closed).
 * 2. Authenticated but unauthorised readers never reach the backend and get a
 *    locked provenance state.
 * 3. Backend responses are surfaced as live only when authenticated, 2xx and
 *    contract-valid; otherwise the isolated preview dataset is returned with
 *    an explicit reason, endpoint and check time.
 * 4. Live data is never returned to an unauthenticated caller.
 */
export async function readModule<T>(opts: ReadModuleOptions<T>): Promise<Sourced<T>> {
  const checkedAt = new Date().toISOString();
  const session = await getSession();

  if (session.status === "authenticated" && !can(session.viewer.role, opts.capability)) {
    return sampleSourced({
      data: opts.fallback(),
      state: "forbidden",
      endpoint: opts.endpoint,
      checkedAt,
      status: null,
      reason: `Your role (${session.viewer.role}) does not include "${CAPABILITY_LABELS[opts.capability]}". Live data is hidden.`,
    });
  }

  const res = await backendRequest<unknown>(opts.endpoint, { searchParams: opts.searchParams });

  if (res.ok) {
    if (session.status !== "authenticated") {
      return sampleSourced({
        data: opts.fallback(),
        state: "unauthenticated",
        endpoint: opts.endpoint,
        checkedAt,
        status: res.status,
        requestId: res.requestId,
        reason: "Sign-in is required before live company data can be shown.",
      });
    }
    const parsed = opts.contract(res.data);
    if (parsed.ok) {
      const warning =
        parsed.dropped > 0
          ? `${parsed.dropped} record${parsed.dropped === 1 ? "" : "s"} from the backend were ignored because they did not match the expected contract (${opts.schemaNote}).`
          : undefined;
      return liveSourced(parsed.data, {
        endpoint: opts.endpoint,
        checkedAt,
        status: res.status,
        requestId: res.requestId,
        warning,
      });
    }
    return sampleSourced({
      data: opts.fallback(),
      state: "error",
      endpoint: opts.endpoint,
      checkedAt,
      status: res.status,
      requestId: res.requestId,
      reason: `Backend response did not match the expected contract (${opts.schemaNote}). ${parsed.reason}`,
    });
  }

  return sampleSourced({
    data: opts.fallback(),
    state: stateFromFailureCode(res.error.code, opts.notFoundState),
    endpoint: opts.endpoint,
    checkedAt,
    status: res.status,
    requestId: res.requestId,
    reason: describeFailure(res.error),
  });
}
