import { NextResponse, type NextRequest } from "next/server";

/**
 * Request hardening for every dashboard route (Next.js 16 proxy conventions).
 * - Blocks cross-site mutation requests (defence-in-depth on top of Next's
 *   built-in Server Action origin checks and per-action capability guards).
 * - Marks all dashboard responses private/no-store so authenticated or
 *   sensitive content is never stored in shared caches.
 * - Performs no auth redirects: operator sign-in is owned by the backend, and
 *   without a verified session the app stays in a clearly labelled read-only
 *   preview with every mutation blocked server-side.
 */
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function firstHost(value: string | null): string {
  return (value ?? "").split(",")[0]?.trim() ?? "";
}

export function proxy(request: NextRequest) {
  if (MUTATING_METHODS.has(request.method)) {
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite === "cross-site") {
      return NextResponse.json(
        { error: "Cross-site request blocked." },
        { status: 403, headers: { "cache-control": "no-store" } },
      );
    }
    const origin = request.headers.get("origin");
    if (origin) {
      let originHost = "";
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = "";
      }
      const expectedHost =
        firstHost(request.headers.get("x-forwarded-host")) || firstHost(request.headers.get("host"));
      if (!originHost || !expectedHost || originHost !== expectedHost) {
        return NextResponse.json(
          { error: "Cross-origin request blocked." },
          { status: 403, headers: { "cache-control": "no-store" } },
        );
      }
    }
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
