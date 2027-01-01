/**
 * Server-side backend connection settings, kept free of the `server-only`
 * guard because `proxy.ts` (which runs before rendering) shares the same
 * auth gate as Server Components. Values are read from the environment at
 * call time and never exposed to the browser.
 */

export const BACKEND_TOKEN_ENV = "GRITGRID_API_BEARER_TOKEN";

export function getApiBaseUrl(): string | null {
  const raw = process.env.GRITGRID_API_BASE_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}
