import { NextResponse, type NextRequest } from "next/server";
import {
  FORGOT_PASSWORD_PATH,
  LOGIN_PATH,
  OWNER_SETUP_PATH,
  SET_PASSWORD_PATH,
  isDashboardApiPath,
  isPasswordChangeAllowedPath,
  isPublicPath,
  loginHref,
  sanitizeNextPath,
} from "@/lib/auth/policy";
import { resolveSession } from "@/lib/auth/session-core";

const NO_STORE = { "cache-control": "no-store" };

/**
 * Runs before every non-asset request. Dashboard pages and dashboard API
 * routes are denied by default and require a verified session; unauthenticated
 * requests are redirected to the login page (pages) or answered with 401
 * (API), before any dashboard code renders.
 *
 * A session that still has to replace its temporary owner password is
 * restricted to /set-password and sign-out: every other page redirects there
 * and every other API route answers 403.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await resolveSession(request.headers.get("cookie"));

  if (session.status === "authenticated" && session.mustChangePassword) {
    if (isPasswordChangeAllowedPath(pathname)) return NextResponse.next();
    if (isDashboardApiPath(pathname)) {
      return NextResponse.json(
        { error: "password_change_required" },
        { status: 403, headers: NO_STORE },
      );
    }
    const response = NextResponse.redirect(new URL(SET_PASSWORD_PATH, request.url));
    response.headers.set("cache-control", "no-store");
    return response;
  }

  if (isPublicPath(pathname)) {
    if (session.status === "authenticated") {
      if (pathname === LOGIN_PATH) {
        // Signed-in visitors never see the login page again.
        const destination = sanitizeNextPath(request.nextUrl.searchParams.get("next"));
        return NextResponse.redirect(new URL(destination, request.url));
      }
      if (pathname === FORGOT_PASSWORD_PATH || pathname === OWNER_SETUP_PATH) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    }
    return NextResponse.next();
  }

  if (session.status === "authenticated") {
    // Fully signed in visitors have no password change to make.
    if (pathname === SET_PASSWORD_PATH) return NextResponse.redirect(new URL("/", request.url));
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
