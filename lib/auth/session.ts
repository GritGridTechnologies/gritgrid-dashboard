import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { resolveSession, type SessionFailureCode, type SessionState, type Viewer } from "@/lib/auth/session-core";

export type { SessionFailureCode, SessionState, Viewer };

/**
 * Server-component view of the session: the same backend verification as the
 * proxy, memoised per request so the layout, pages and actions share one
 * check. An unverified request is always unauthenticated — there is no
 * fallback identity or preview session.
 */
export const getSession = cache(async (): Promise<SessionState> => {
  let forwardedCookie = "";
  try {
    const jar = await cookies();
    forwardedCookie = jar
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
  } catch {
    forwardedCookie = "";
  }

  return resolveSession(forwardedCookie);
});
