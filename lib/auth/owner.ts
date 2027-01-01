/**
 * Interim single-owner sign-in until the gritgrid-ai backend publishes its own
 * auth contract. The owner's email, password hash and session secret live only
 * in server-side environment variables; nothing is stored in a database.
 *
 * Intentionally not marked `server-only` so `proxy.ts` can verify the signed
 * session cookie before any dashboard route renders.
 */

import {
  bytesToBase64Url,
  constantTimeEqualText,
  parsePasswordHash,
  verifyPasswordHash,
} from "@/lib/auth/owner-password";

export const OWNER_ENV = {
  email: "GRITGRID_OWNER_EMAIL",
  passwordHash: "GRITGRID_OWNER_PASSWORD_HASH",
  mustChangePassword: "GRITGRID_OWNER_MUST_CHANGE_PASSWORD",
  sessionSecret: "GRITGRID_SESSION_SECRET",
} as const;

export const OWNER_SESSION_COOKIE = "gg_owner_session";

const SESSION_TOKEN_VERSION = "gg1";
const MIN_SESSION_SECRET_LENGTH = 32;
const MUST_CHANGE_SESSION_MAX_AGE_SECONDS = 15 * 60;
const STANDARD_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
const OWNER_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const textEncoder = new TextEncoder();

export type OwnerConfig = {
  email: string;
  passwordHash: string;
  mustChangePassword: boolean;
  sessionSecret: string;
};

export type OwnerConfigState =
  | { status: "configured"; config: OwnerConfig }
  | { status: "not_configured"; missing: string[]; malformed: string[] };

export type OwnerSession = {
  email: string;
  mustChangePassword: boolean;
};

function readEnv(env: Record<string, string | undefined>, name: string): string {
  return (env[name] ?? "").trim();
}

/** Fail closed: every variable must be present and well formed. */
export function readOwnerConfig(env: Record<string, string | undefined> = process.env): OwnerConfigState {
  const missing: string[] = [];
  const malformed: string[] = [];

  const email = readEnv(env, OWNER_ENV.email).toLowerCase();
  const passwordHash = readEnv(env, OWNER_ENV.passwordHash);
  const mustChangeRaw = readEnv(env, OWNER_ENV.mustChangePassword).toLowerCase();
  const sessionSecret = readEnv(env, OWNER_ENV.sessionSecret);

  if (!email) missing.push(OWNER_ENV.email);
  else if (email.length > 254 || !OWNER_EMAIL_PATTERN.test(email)) malformed.push(OWNER_ENV.email);

  if (!passwordHash) missing.push(OWNER_ENV.passwordHash);
  else if (!parsePasswordHash(passwordHash)) malformed.push(OWNER_ENV.passwordHash);

  if (!mustChangeRaw) missing.push(OWNER_ENV.mustChangePassword);
  else if (mustChangeRaw !== "true" && mustChangeRaw !== "false") malformed.push(OWNER_ENV.mustChangePassword);

  if (!sessionSecret) missing.push(OWNER_ENV.sessionSecret);
  else if (sessionSecret.length < MIN_SESSION_SECRET_LENGTH) malformed.push(OWNER_ENV.sessionSecret);

  if (missing.length > 0 || malformed.length > 0) {
    return { status: "not_configured", missing, malformed };
  }

  return {
    status: "configured",
    config: {
      email,
      passwordHash,
      mustChangePassword: mustChangeRaw === "true",
      sessionSecret,
    },
  };
}

export function isOwnerConfigured(): boolean {
  return readOwnerConfig().status === "configured";
}

export function readCookie(cookieHeader: string | null | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    const value = part.slice(separator + 1).trim();
    return value.length > 0 ? value : null;
  }
  return null;
}

async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, textEncoder.encode(message));
  return new Uint8Array(signature);
}

async function sha256(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", textEncoder.encode(value)));
}

/**
 * Compares an email without leaking its length through timing. Both sides are
 * hashed first so the constant-time comparison always sees equal lengths.
 */
export async function ownerEmailMatches(candidate: string, configuredEmail: string): Promise<boolean> {
  const [left, right] = await Promise.all([
    sha256(candidate.trim().toLowerCase()),
    sha256(configuredEmail.trim().toLowerCase()),
  ]);
  return constantTimeEqualText(
    bytesToBase64Url(left),
    bytesToBase64Url(right),
  );
}

export async function verifyOwnerPassword(password: string, encodedHash: string): Promise<boolean> {
  return verifyPasswordHash(password, encodedHash);
}

/**
 * Fingerprint binds a session to the current password hash and must-change
 * flag. Rotating the hash or the secret therefore invalidates every session
 * that was issued under the previous environment.
 */
async function ownerSessionFingerprint(config: OwnerConfig): Promise<string> {
  const digest = await hmacSha256(
    config.sessionSecret,
    `owner-password|${config.passwordHash}|${config.mustChangePassword ? "1" : "0"}`,
  );
  return bytesToBase64Url(digest.slice(0, 16));
}

export async function createOwnerSessionToken(
  config: OwnerConfig,
  now = Date.now(),
): Promise<{ token: string; maxAgeSeconds: number }> {
  const maxAgeSeconds = config.mustChangePassword
    ? MUST_CHANGE_SESSION_MAX_AGE_SECONDS
    : STANDARD_SESSION_MAX_AGE_SECONDS;
  const expiresAt = Math.floor(now / 1000) + maxAgeSeconds;
  const flag = config.mustChangePassword ? "1" : "0";
  const fingerprint = await ownerSessionFingerprint(config);
  const signature = bytesToBase64Url(
    await hmacSha256(config.sessionSecret, `${SESSION_TOKEN_VERSION}|${flag}|${expiresAt}|${fingerprint}`),
  );
  return {
    token: `${SESSION_TOKEN_VERSION}.${flag}.${expiresAt}.${fingerprint}.${signature}`,
    maxAgeSeconds,
  };
}

export async function verifyOwnerSessionToken(
  token: string,
  config: OwnerConfig,
  now = Date.now(),
): Promise<{ mustChangePassword: boolean } | null> {
  const parts = token.split(".");
  if (parts.length !== 5) return null;

  const [version, flag, expiresText, fingerprint, signature] = parts as [string, string, string, string, string];
  if (version !== SESSION_TOKEN_VERSION) return null;
  if (flag !== "0" && flag !== "1") return null;
  if (!/^\d{1,12}$/.test(expiresText)) return null;
  if (!fingerprint || !signature) return null;

  const expiresAt = Number(expiresText);
  if (!Number.isFinite(expiresAt) || expiresAt * 1000 <= now) return null;

  const expectedSignature = bytesToBase64Url(
    await hmacSha256(config.sessionSecret, `${version}|${flag}|${expiresText}|${fingerprint}`),
  );
  if (!constantTimeEqualText(signature, expectedSignature)) return null;

  const expectedFingerprint = await ownerSessionFingerprint(config);
  if (!constantTimeEqualText(fingerprint, expectedFingerprint)) return null;

  return { mustChangePassword: flag === "1" };
}

/**
 * Resolves an interim owner session from the request cookies. Returns null for
 * anything missing, malformed, expired, rotated or unverifiable — the caller
 * then treats the request as unauthenticated.
 */
export async function resolveOwnerSession(cookieHeader: string | null | undefined): Promise<OwnerSession | null> {
  const token = readCookie(cookieHeader, OWNER_SESSION_COOKIE);
  if (!token) return null;

  const state = readOwnerConfig();
  if (state.status !== "configured") return null;

  const verified = await verifyOwnerSessionToken(token, state.config);
  if (!verified) return null;

  return { email: state.config.email, mustChangePassword: verified.mustChangePassword };
}
