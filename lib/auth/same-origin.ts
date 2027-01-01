import type { NextRequest } from "next/server";

/**
 * Rejects cross-site POSTs to the auth routes. Browsers always send `Origin`
 * on POST, so a missing or mismatched value is treated as untrusted.
 */
export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  try {
    const originHost = new URL(origin).host;
    return originHost === host || originHost === request.nextUrl.host;
  } catch {
    return false;
  }
}
