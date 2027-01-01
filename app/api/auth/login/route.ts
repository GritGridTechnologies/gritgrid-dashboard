import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getApiBaseUrl } from "@/lib/backend/config";
import { isSameOriginRequest } from "@/lib/auth/same-origin";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3)
    .max(254)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."),
  password: z.string().min(1).max(1024),
});

/**
 * BFF sign-in endpoint. The browser never talks to the identity backend and
 * never sees a credential or token: this route is the only place credentials
 * are handled, server-side.
 *
 * Fail-closed: the backend contract published for the gritgrid-ai service
 * documents session verification (`GET /auth/me`) but no sign-in endpoint, so
 * there is nothing that can verify a password yet. This route therefore never
 * accepts credentials and never issues a session. When the backend publishes
 * its sign-in endpoint, this handler is the only file that changes: forward
 * the validated body there, relay the session cookie as an httpOnly, Secure,
 * SameSite cookie on this origin, and return the viewer.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "forbidden", message: "Cross-site sign-in requests are not accepted." },
      { status: 403, headers: NO_STORE },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_request", message: "Enter your work email and password." },
      { status: 400, headers: NO_STORE },
    );
  }

  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", message: "Enter your work email and password." },
      { status: 400, headers: NO_STORE },
    );
  }

  const backendConfigured = getApiBaseUrl() !== null;

  return NextResponse.json(
    {
      error: "not_configured",
      message: backendConfigured
        ? "Sign-in is not configured yet: the GritGrid backend does not publish a sign-in endpoint. Contact the dashboard owner to enable access."
        : "Sign-in is not configured yet: the GritGrid backend URL is missing on the server. Contact the dashboard owner to enable access.",
    },
    { status: 503, headers: NO_STORE },
  );
}
