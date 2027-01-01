import "server-only";
import { redirect } from "next/navigation";
import { getSession, type Viewer } from "@/lib/auth/session";
import { can, CAPABILITY_LABELS, type Capability } from "@/lib/auth/permissions";
import { loginHref, SET_PASSWORD_PATH } from "@/lib/auth/policy";
import type { OwnerSlot } from "@/lib/auth/owner";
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
 * A session that still has to replace its temporary owner password can never
 * mutate anything — regardless of its role.
 */
export async function authorize(capability: Capability): Promise<Authorized> {
  const session = await getSession();
  if (session.status !== "authenticated") {
    return {
      ok: false,
      result: actionError("unauthenticated", `Sign-in required. ${session.reason}`),
    };
  }
  if (session.mustChangePassword) {
    return {
      ok: false,
      result: actionError("forbidden", "Set your permanent password before making changes."),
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
  return session.status === "authenticated" && !session.mustChangePassword ? session.viewer : null;
}

/**
 * Page/layout gate. Layouts and pages render in parallel, so the dashboard
 * layout calls this and every dashboard page calls it as its first statement:
 * neither dashboard UI nor the data fetch behind it runs without a verified
 * session, independent of the proxy. A temporary-password session is sent to
 * the one page it is allowed to open.
 */
export async function requireDashboardSession(): Promise<Viewer> {
  const session = await getSession();
  if (session.status !== "authenticated") redirect(loginHref());
  if (session.mustChangePassword) redirect(SET_PASSWORD_PATH);
  return session.viewer;
}

/**
 * Gate for /set-password: only a restricted (temporary-password) session may
 * render it. Anonymous visitors sign in first; fully signed-in visitors have
 * nothing to change here and go to the dashboard. Returns which owner slot is
 * signed in so the page can show that owner's environment variable names.
 */
export async function requirePasswordChangeSession(): Promise<{ viewer: Viewer; ownerSlot: OwnerSlot | null }> {
  const session = await getSession();
  if (session.status !== "authenticated") redirect(loginHref());
  if (!session.mustChangePassword) redirect("/");
  return { viewer: session.viewer, ownerSlot: session.ownerSlot };
}
