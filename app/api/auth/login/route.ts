import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth/same-origin";
import {
  OWNER_SESSION_COOKIE,
  createOwnerSessionToken,
  ownerEmailMatches,
  readOwnerCatalog,
  verifyOwnerPassword,
  type OwnerConfig,
} from "@/lib/auth/owner";
import { checkLoginRateLimit, clearLoginFailures, recordLoginFailure } from "@/lib/auth/rate-limit";
import { SET_PASSWORD_PATH } from "@/lib/auth/policy";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

/** Small fixed delay after a failed attempt so guesses cannot be rushed. */
const FAILURE_DELAY_MS = 350;

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password.";

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3)
    .max(254)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."),
  password: z.string().min(1).max(1024),
});

function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  return `owner-login:${ip}`;
}

function isSecureRequest(request: NextRequest): boolean {
  return request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Interim owner sign-in. Credentials are verified only on this server against
 * the env-configured owner emails and PBKDF2 password hashes (owner 1 and an
 * optional owner 2), then a signed, httpOnly session cookie naming that owner
 * is issued. Every failure path answers the same generic message, and a
 * missing or malformed configuration fails closed with 503 — no fallback
 * credentials exist anywhere in the app.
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
      { error: "invalid_request", message: "Enter your email and password." },
      { status: 400, headers: NO_STORE },
    );
  }

  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", message: "Enter a valid email address and password." },
      { status: 400, headers: NO_STORE },
    );
  }

  const key = clientKey(request);
  const limit = checkLoginRateLimit(key);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "rate_limited", message: "Too many sign-in attempts. Wait a few minutes and try again." },
      {
        status: 429,
        headers: { ...NO_STORE, "retry-after": String(limit.retryAfterSeconds) },
      },
    );
  }

  const { owners } = readOwnerCatalog();
  if (owners.length === 0) {
    return NextResponse.json(
      {
        error: "not_configured",
        message:
          "Sign-in is not configured yet: owner sign-in settings are missing or incomplete on the server. Contact the dashboard owner to enable access.",
      },
      { status: 503, headers: NO_STORE },
    );
  }

  const { email, password } = parsed.data;

  // Email and password checks always run for every configured owner so an
  // unknown email, the other owner's email and a wrong password cost the same
  // work and return the same message.
  const outcomes = await Promise.all(
    owners.map(async (owner) => {
      const [emailMatches, passwordMatches] = await Promise.all([
        ownerEmailMatches(email, owner.email),
        verifyOwnerPassword(password, owner.passwordHash),
      ]);
      return emailMatches && passwordMatches ? owner : null;
    }),
  );

  // Duplicate owner emails are already rejected by readOwnerCatalog; requiring
  // exactly one match keeps an ambiguous configuration from ever signing in.
  const matches = outcomes.filter((owner): owner is OwnerConfig => owner !== null);
  const matched = matches.length === 1 ? matches[0] : null;

  if (!matched) {
    recordLoginFailure(key);
    await delay(FAILURE_DELAY_MS);
    return NextResponse.json(
      { error: "invalid_credentials", message: INVALID_CREDENTIALS_MESSAGE },
      { status: 401, headers: NO_STORE },
    );
  }

  clearLoginFailures(key);

  const { token, maxAgeSeconds } = await createOwnerSessionToken(matched);
  const mustChangePassword = matched.mustChangePassword;

  const response = NextResponse.json(
    {
      ok: true,
      mustChangePassword,
      redirectTo: mustChangePassword ? SET_PASSWORD_PATH : null,
    },
    { headers: NO_STORE },
  );

  response.cookies.set({
    name: OWNER_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });

  return response;
}
