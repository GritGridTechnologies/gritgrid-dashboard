import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { backendRequest, describeFailure } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { isRole, type Role } from "@/lib/auth/permissions";

export type Viewer = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title?: string;
};

export type SessionState =
  | { status: "authenticated"; viewer: Viewer; checkedAt: string }
  | { status: "unauthenticated"; reason: string; checkedAt: string };

type BackendSessionPayload = {
  user?: { id?: string; name?: string; email?: string; role?: string; title?: string };
  id?: string;
  name?: string;
  email?: string;
  role?: string;
};

/**
 * Resolves the signed-in operator from the existing backend (`GET /auth/me`)
 * using the incoming request cookies. If the backend has no session endpoint
 * or no valid session, the dashboard runs in an unauthenticated, read-only
 * preview state — no synthetic identities are created.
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
      reason: "No operator session cookie is present. Sign in through the GritGrid backend to enable write actions.",
      checkedAt,
    };
  }

  const res = await backendRequest<BackendSessionPayload>(ENDPOINTS.session, {
    timeoutMs: 4000,
    forwardCookie: forwardedCookie,
  });

  if (!res.ok) {
    return {
      status: "unauthenticated",
      reason:
        res.error.code === "not_found" || res.error.code === "not_configured"
          ? "Session verification is not available on the backend yet."
          : describeFailure(res.error),
      checkedAt,
    };
  }

  const payload = res.data?.user ?? res.data;
  const raw = payload as { id?: string; name?: string; email?: string; role?: string; title?: string } | undefined;
  if (!raw?.id || !raw.email || !isRole(raw.role)) {
    return {
      status: "unauthenticated",
      reason: "Backend session response was missing a verified identity or role.",
      checkedAt,
    };
  }

  return {
    status: "authenticated",
    viewer: {
      id: raw.id,
      name: raw.name ?? raw.email,
      email: raw.email,
      role: raw.role,
      title: raw.title,
    },
    checkedAt,
  };
});
