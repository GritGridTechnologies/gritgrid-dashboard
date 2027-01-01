import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATH, isDashboardApiPath, isPublicPath, loginHref, sanitizeNextPath } from "@/lib/auth/policy";
import { resolveSession } from "@/lib/auth/session-core";

const NO_STORE = { "cache-control": "no-store" };

/**
 * Runs before every non-asset request. Dashboard pages and dashboard API
 * routes are denied by default and require a session verified against the
 * backend; unauthenticated requests are redirected to the login page (pages)
 * or answered with 401 (API), before any dashboard code renders.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isPublicPath(pathname)) {
    if (pathname === LOGIN_PATH) {
      // Signed-in visitors never see the login page again.
      const cookieHeader = request.headers.get("cookie");
      if (cookieHeader) {
        const session = await resolveSession(cookieHeader);
        if (session.status === "authenticated") {
          const destination = sanitizeNextPath(request.nextUrl.searchParams.get("next"));
          return NextResponse.redirect(new URL(destination, request.url));
        }
      }
    }
    return NextResponse.next();
  }

  const session = await resolveSession(request.headers.get("cookie"));
  if (session.status === "authenticated") {
    return NextResponse.next();
  }

  if (isDashboardApiPath(pathname)) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401, headers: NO_STORE });
  }

  const response = NextResponse.redirect(new URL(loginHref(`${pathname}${search}`), request.url));
  response.headers.set("cache-control", "no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/).*)"],
};
