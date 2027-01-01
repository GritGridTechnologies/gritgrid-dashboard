import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATH } from "@/lib/auth/policy";
import { isSameOriginRequest } from "@/lib/auth/same-origin";

export const dynamic = "force-dynamic";

/**
 * Signs the visitor out: clears every cookie this origin holds (the session
 * cookie is forwarded to the backend for GET /auth/me, so removing it ends
 * access immediately) and sends the browser back to the login page. The
 * backend contract does not document a logout endpoint, so there is no
 * server-side revocation call to make and no token is stored on this server.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: { "cache-control": "no-store" } });
  }

  const response = NextResponse.redirect(new URL(LOGIN_PATH, request.url), 303);
  const secure = request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";

  for (const { name } of request.cookies.getAll()) {
    response.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      expires: new Date(0),
      httpOnly: true,
      secure,
      sameSite: "lax",
    });
  }

  response.headers.set("cache-control", "no-store");
  return response;
}
