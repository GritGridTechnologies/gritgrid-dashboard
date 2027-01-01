import { BACKEND_TOKEN_ENV, getApiBaseUrl } from "@/lib/backend/config";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { isRole, type Role } from "@/lib/auth/permissions";
import { isOwnerConfigured, resolveOwnerSession, type OwnerSlot } from "@/lib/auth/owner";

export type Viewer = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title?: string;
};

export type SessionFailureCode =
  | "not_configured"
  | "no_session"
  | "rejected"
  | "session_endpoint_missing"
  | "backend_unreachable"
  | "invalid_response";

/**
 * Where a verified session came from: the interim owner sign-in
 * (`owner`, verified on this server from env-configured credentials) or the
 * GritGrid identity backend (`backend`, verified via GET /auth/me).
 */
export type AuthSource = "owner" | "backend";

export type SessionState =
  | {
      status: "authenticated";
      viewer: Viewer;
      checkedAt: string;
      authSource: AuthSource;
      /** Which env-configured owner signed in; null for backend sessions. */
      ownerSlot: OwnerSlot | null;
      mustChangePassword: boolean;
    }
  | { status: "unauthenticated"; code: SessionFailureCode; reason: string; checkedAt: string };

/** Owner 1 keeps its original identity so existing sessions and UI are unchanged. */
const OWNER_IDENTITIES: Record<OwnerSlot, { id: string; name: string; title: string }> = {
  owner1: { id: "owner", name: "Workspace owner", title: "Owner sign-in" },
  owner2: { id: "owner-2", name: "Second owner", title: "Owner 2 sign-in" },
};

type BackendIdentity = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  title?: string;
};

type BackendSessionPayload = { user?: BackendIdentity } & BackendIdentity;

const SESSION_TIMEOUT_MS = 4000;

/** Whether the server has what it needs to verify a sign-in at all. */
export type SignInReadiness = "ready" | "not_configured" | "unreachable";

function unauthenticated(code: SessionFailureCode, reason: string, checkedAt: string): SessionState {
  return { status: "unauthenticated", code, reason, checkedAt };
}

/**
 * Probes the configured backend for the documented session endpoint so the
 * login page can tell a visitor "sign-in is not configured" instead of
 * "sign in below" when the backend contract is missing. A cookie-less call is
 * enough: any answer other than 404/405 proves the endpoint exists.
 */
export async function checkSignInReadiness(): Promise<SignInReadiness> {
  if (isOwnerConfigured()) return "ready";

  const base = getApiBaseUrl();
  if (!base) return "not_configured";

  const headers: Record<string, string> = { accept: "application/json" };
  const bearer = process.env[BACKEND_TOKEN_ENV]?.trim();
  if (bearer) headers.authorization = `Bearer ${bearer}`;

  try {
    const res = await fetch(`${base}${ENDPOINTS.session}`, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
    });
    if (res.status === 404 || res.status === 405) return "not_configured";
    return "ready";
  } catch {
    return "unreachable";
  }
}

/**
 * The single definition of "signed in": forwards the browser's cookies to the
 * GritGrid backend (`GET /auth/me`) and accepts only a response carrying a
 * verified identity and a known role. Never creates a synthetic session.
 *
 * Intentionally not marked `server-only` so `proxy.ts` can run this exact
 * check before any dashboard route renders.
 */
export async function resolveSession(cookieHeader: string | null | undefined): Promise<SessionState> {
  const checkedAt = new Date().toISOString();

  // Interim owner session, verified locally from the signed cookie.
  const owner = await resolveOwnerSession(cookieHeader);
  if (owner) {
    const identity = OWNER_IDENTITIES[owner.slot];
    return {
      status: "authenticated",
      viewer: {
        id: identity.id,
        name: identity.name,
        email: owner.email,
        role: "admin",
        title: identity.title,
      },
      checkedAt,
      authSource: "owner",
      ownerSlot: owner.slot,
      mustChangePassword: owner.mustChangePassword,
    };
  }

  const ownerConfigured = isOwnerConfigured();
  const base = getApiBaseUrl();

  if (!base) {
    if (ownerConfigured) {
      return unauthenticated(
        "no_session",
        "There is no active dashboard sign-in in this browser.",
        checkedAt,
      );
    }
    return unauthenticated("not_configured", "Sign-in is not configured: GRITGRID_API_BASE_URL is not set on the server.", checkedAt);
  }

  const cookie = cookieHeader?.trim();
  if (!cookie) {
    return unauthenticated(
      "no_session",
      ownerConfigured
        ? "There is no active dashboard sign-in in this browser."
        : "No session cookie is present in this browser.",
      checkedAt,
    );
  }

  const headers: Record<string, string> = { accept: "application/json", cookie };
  const bearer = process.env[BACKEND_TOKEN_ENV]?.trim();
  if (bearer) headers.authorization = `Bearer ${bearer}`;

  let res: Response;
  try {
    res = await fetch(`${base}${ENDPOINTS.session}`, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
    });
  } catch {
    return unauthenticated("backend_unreachable", "The GritGrid backend could not be reached to verify the session.", checkedAt);
  }

  if (res.status === 404 || res.status === 405) {
    return unauthenticated("session_endpoint_missing", "The connected backend does not expose the GET /auth/me session endpoint.", checkedAt);
  }
  if (res.status === 401 || res.status === 403) {
    return unauthenticated("rejected", "The backend rejected this session. Sign in again.", checkedAt);
  }
  if (!res.ok) {
    return unauthenticated("invalid_response", `The backend session check failed with HTTP ${res.status}.`, checkedAt);
  }

  let payload: BackendSessionPayload | null = null;
  try {
    payload = (await res.json()) as BackendSessionPayload;
  } catch {
    payload = null;
  }

  const raw = payload?.user ?? payload;
  if (!raw || typeof raw !== "object" || !raw.id || !raw.email || !isRole(raw.role)) {
    return unauthenticated("invalid_response", "The backend session response was missing a verified identity or role.", checkedAt);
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
    authSource: "backend",
    ownerSlot: null,
    mustChangePassword: false,
  };
}
