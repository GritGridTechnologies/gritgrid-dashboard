/**
 * Safe internal redirect handling — prevents open redirects from query values
 * such as `?next=`. Only same-origin absolute paths are accepted.
 */
const REDIRECT_ORIGIN = "https://dashboard.gritgrid.invalid";

export function safeRedirectPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return fallback;
  // Reject protocol-relative ("//evil.com"), backslash tricks and control chars.
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || /[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  if (trimmed.includes("\\")) return fallback;
  try {
    const url = new URL(trimmed, REDIRECT_ORIGIN);
    if (url.origin !== REDIRECT_ORIGIN) return fallback;
    if (url.pathname.startsWith("//")) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
