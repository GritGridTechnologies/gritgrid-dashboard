/**
 * Request-path rules shared by `proxy.ts`, the login page and the server
 * guards. Everything is deny-by-default: only the paths listed here are
 * reachable without a verified session.
 */

export const LOGIN_PATH = "/login";
export const FORGOT_PASSWORD_PATH = "/forgot-password";
export const OWNER_SETUP_PATH = "/owner-setup";
export const SET_PASSWORD_PATH = "/set-password";

/** Exact paths that stay reachable without a session. */
const PUBLIC_PATHS = new Set([
  LOGIN_PATH,
  FORGOT_PASSWORD_PATH,
  OWNER_SETUP_PATH,
  "/api/health",
  "/api/auth/login",
  "/api/auth/logout",
  "/favicon.ico",
  "/manifest.webmanifest",
  "/robots.txt",
]);

/** Public asset prefixes (brand marks, icons, social image). */
const PUBLIC_PREFIXES = ["/brand/"];

/**
 * The only destinations a session that still has to replace its temporary
 * password may reach: the set-password page itself and sign-out.
 */
const PASSWORD_CHANGE_ALLOWED_PATHS = new Set([SET_PASSWORD_PATH, "/api/auth/logout"]);

export function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isDashboardApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

export function isPasswordChangeAllowedPath(pathname: string): boolean {
  return PASSWORD_CHANGE_ALLOWED_PATHS.has(pathname);
}

const MAX_NEXT_LENGTH = 512;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/**
 * Accepts only an internal dashboard path as a post-login destination.
 * Anything absolute, protocol-relative, backslash-escaped, pointing back at
 * the login page or targeting an API route falls back to the dashboard home.
 */
export function sanitizeNextPath(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  if (raw.length === 0 || raw.length > MAX_NEXT_LENGTH) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw.includes("\\") || CONTROL_CHARS.test(raw)) return "/";
  if (raw === LOGIN_PATH || raw.startsWith(`${LOGIN_PATH}?`) || raw.startsWith(`${LOGIN_PATH}/`)) return "/";
  if (isDashboardApiPath(raw)) return "/";
  return raw;
}

export function loginHref(nextPath?: string | null): string {
  const safe = sanitizeNextPath(nextPath);
  return safe === "/" ? LOGIN_PATH : `${LOGIN_PATH}?next=${encodeURIComponent(safe)}`;
}
