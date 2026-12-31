/**
 * Pure validation/normalisation for the server-only backend base URL.
 * Kept free of `server-only` and network code so it is unit-testable.
 */
export type BaseUrlResult =
  | { ok: true; url: string }
  | { ok: false; reason: string };

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function normalizeBaseUrl(raw: string | undefined | null): BaseUrlResult {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) {
    return { ok: false, reason: "GRITGRID_API_BASE_URL is not configured on the server." };
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, reason: "GRITGRID_API_BASE_URL is not a valid URL." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "GRITGRID_API_BASE_URL must use https." };
  }
  if (parsed.username || parsed.password) {
    return {
      ok: false,
      reason: "GRITGRID_API_BASE_URL must not embed credentials. Use the server-only bearer variable instead.",
    };
  }
  if (parsed.search || parsed.hash) {
    return { ok: false, reason: "GRITGRID_API_BASE_URL must not include a query string or fragment." };
  }
  if (parsed.protocol === "http:" && !LOCAL_HOSTS.has(parsed.hostname)) {
    return { ok: false, reason: "GRITGRID_API_BASE_URL must use https outside localhost." };
  }

  const pathname = parsed.pathname.replace(/\/+$/, "");
  const suffix = pathname === "/" ? "" : pathname;
  return { ok: true, url: `${parsed.origin}${suffix}` };
}
