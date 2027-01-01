import "server-only";
import { redirect } from "next/navigation";
import { getSession, type Viewer } from "@/lib/auth/session";
import { can, CAPABILITY_LABELS, type Capability } from "@/lib/auth/permissions";
import { loginHref } from "@/lib/auth/policy";
import type { ActionErrorCode, ActionResult } from "@/lib/actions/types";

export type { ActionErrorCode, ActionResult };

export function actionError(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> {
  return { ok: false, code, message, fieldErrors };
}

export type Authorized =
  | { ok: true; viewer: Viewer }
  | { ok: false; result: ActionResult<never> };

/**
 * Server-side permission gate for every mutation. Fails closed: a valid
 * session is required first, then the capability for the specific operation.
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

export async function requireViewer(): Promise<Viewer | null> {
  const session = await getSession();
  return session.status === "authenticated" ? session.viewer : null;
}

/**
 * Page/layout gate. Layouts and pages render in parallel, so the dashboard
 * layout calls this and every dashboard page calls it as its first statement:
 * neither dashboard UI nor the data fetch behind it runs without a verified
 * session, independent of the proxy.
 */
export async function requireDashboardSession(): Promise<Viewer> {
  const session = await getSession();
  if (session.status !== "authenticated") redirect(loginHref());
  return session.viewer;
}
