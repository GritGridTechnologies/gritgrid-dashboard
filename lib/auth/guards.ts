import "server-only";
import { getSession, type Viewer } from "@/lib/auth/session";
import { can, CAPABILITY_LABELS, type Capability } from "@/lib/auth/permissions";
import { actionError } from "@/lib/actions/errors";
import type { ActionErrorCode, ActionResult } from "@/lib/actions/types";

export type { ActionErrorCode, ActionResult };
export { actionError };

export type Authorized =
  | { ok: true; viewer: Viewer }
  | { ok: false; result: ActionResult<never> };

/**
 * Server-side permission gate for every mutation. Fails closed: a valid
 * session is required first, then the capability for the specific operation.
 * In preview mode (no verified session) every mutation is blocked here, not
 * just disabled in the UI.
 */
export async function authorize(capability: Capability): Promise<Authorized> {
  const session = await getSession();
  if (session.status !== "authenticated") {
    return {
      ok: false,
      result: actionError("unauthenticated", `Sign-in required. ${session.reason}`),
    };
  }
  if (!can(session.viewer.role, capability)) {
    return {
      ok: false,
      result: actionError(
        "forbidden",
        `Your role (${session.viewer.role}) does not include "${CAPABILITY_LABELS[capability]}". Ask an administrator for access.`,
      ),
    };
  }
  return { ok: true, viewer: session.viewer };
}

/** Requires every listed capability (used when one action touches two areas). */
export async function authorizeAll(capabilities: readonly Capability[]): Promise<Authorized> {
  const session = await getSession();
  if (session.status !== "authenticated") {
    return {
      ok: false,
      result: actionError("unauthenticated", `Sign-in required. ${session.reason}`),
    };
  }
  for (const capability of capabilities) {
    if (!can(session.viewer.role, capability)) {
      return {
        ok: false,
        result: actionError(
          "forbidden",
          `Your role (${session.viewer.role}) does not include "${CAPABILITY_LABELS[capability]}". Ask an administrator for access.`,
        ),
      };
    }
  }
  return { ok: true, viewer: session.viewer };
}

export async function requireViewer(): Promise<Viewer | null> {
  const session = await getSession();
  return session.status === "authenticated" ? session.viewer : null;
}

export function actorOf(viewer: Viewer): { id: string; name: string; role: string } {
  return { id: viewer.id, name: viewer.name, role: viewer.role };
}
