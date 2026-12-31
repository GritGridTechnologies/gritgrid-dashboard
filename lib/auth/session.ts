import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { backendRequest, describeFailure } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { sessionPayloadSchema } from "@/lib/contracts/common";
import { isRole, type Role } from "@/lib/auth/permissions";

export type Viewer = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title?: string;
};

export type SessionFailureCode = "no_session_cookie" | "auth_unavailable" | "invalid_session" | "backend_error";

export type SessionState =
  | { status: "authenticated"; viewer: Viewer; checkedAt: string; requestId?: string }
  | { status: "unauthenticated"; code: SessionFailureCode; reason: string; checkedAt: string };

/**
 * Resolves the signed-in operator from the existing backend (`GET /auth/me`)
 * using the incoming request cookies. If the backend has no session endpoint
 * or no valid session, the dashboard runs in an unauthenticated, read-only
 * preview state — no synthetic identities are created.
 *
 * Cookie assumptions (see README "Security model"):
 * - the dashboard never issues or stores its own session cookie;
 * - incoming cookies (which may include an HttpOnly, Secure, SameSite backend
 *   session cookie) are forwarded verbatim over the server-to-server call;
 * - expired sessions simply fail this check, so every action fails closed.
 */
export const getSession = cache(async (): Promise<SessionState> => {
  const checkedAt = new Date().toISOString();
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

  if (!forwardedCookie) {
    return {
      status: "unauthenticated",
      code: "no_session_cookie",
      reason: "No operator session cookie is present. Sign in through the GritGrid backend to enable live data and write actions.",
      checkedAt,
    };
  }

  const res = await backendRequest<unknown>(ENDPOINTS.session, {
    timeoutMs: 4000,
    retries: 0,
    forwardCookie: forwardedCookie,
  });

  if (!res.ok) {
    const unavailable =
      res.error.code === "not_found" || res.error.code === "not_implemented" || res.error.code === "not_configured";
    return {
      status: "unauthenticated",
      code: unavailable ? "auth_unavailable" : res.error.code === "unauthorized" || res.error.code === "forbidden" ? "invalid_session" : "backend_error",
      reason: unavailable
        ? "Session verification (GET /auth/me) is not available on the backend yet."
        : describeFailure(res.error),
      checkedAt,
    };
  }

  const parsed = sessionPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    return {
      status: "unauthenticated",
      code: "invalid_session",
      reason: "Backend session response was missing a verified identity or role.",
      checkedAt,
    };
  }

  const raw = "user" in parsed.data ? parsed.data.user : parsed.data;
  if (!isRole(raw.role)) {
    return {
      status: "unauthenticated",
      code: "invalid_session",
      reason: "Backend session returned an unrecognised role.",
      checkedAt,
    };
  }

  return {
    status: "authenticated",
    viewer: {
      id: raw.id,
      name: raw.name || raw.email,
      email: raw.email,
      role: raw.role,
      title: raw.title,
    },
    checkedAt,
    requestId: res.requestId,
  };
});
