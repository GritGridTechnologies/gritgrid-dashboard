/**
 * Interim owner sign-in until the gritgrid-ai backend publishes its own auth
 * contract. Up to two owners — owner 1 (original variables) and an optional
 * owner 2 — keep their email, password hash and must-change flag only in
 * server-side environment variables; nothing is stored in a database. Both
 * share GRITGRID_SESSION_SECRET.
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

export type OwnerSlot = "owner1" | "owner2";

export type OwnerEnvNames = {
  email: string;
  passwordHash: string;
  mustChangePassword: string;
};

/** Owner 1 keeps the original variable names unchanged. */
export const OWNER_ENV = {
  email: "GRITGRID_OWNER_EMAIL",
  passwordHash: "GRITGRID_OWNER_PASSWORD_HASH",
  mustChangePassword: "GRITGRID_OWNER_MUST_CHANGE_PASSWORD",
  sessionSecret: "GRITGRID_SESSION_SECRET",
} as const;

/** Optional second owner; reuses GRITGRID_SESSION_SECRET. */
export const OWNER2_ENV = {
  email: "GRITGRID_OWNER2_EMAIL",
  passwordHash: "GRITGRID_OWNER2_PASSWORD_HASH",
  mustChangePassword: "GRITGRID_OWNER2_MUST_CHANGE_PASSWORD",
} as const;

const OWNER_ENV_BY_SLOT: Record<OwnerSlot, OwnerEnvNames> = {
  owner1: {
    email: OWNER_ENV.email,
    passwordHash: OWNER_ENV.passwordHash,
    mustChangePassword: OWNER_ENV.mustChangePassword,
  },
  owner2: {
    email: OWNER2_ENV.email,
    passwordHash: OWNER2_ENV.passwordHash,
    mustChangePassword: OWNER2_ENV.mustChangePassword,
  },
};

export function ownerEnvNames(slot: OwnerSlot): OwnerEnvNames {
  return { ...OWNER_ENV_BY_SLOT[slot] };
}

export const OWNER_SESSION_COOKIE = "gg_owner_session";

const SESSION_TOKEN_VERSION = "gg2";
/** Token format issued before owner 2 existed; still honored for owner 1 only. */
const LEGACY_OWNER1_TOKEN_VERSION = "gg1";
const SLOT_TOKEN_CODE: Record<OwnerSlot, string> = { owner1: "1", owner2: "2" };
const MIN_SESSION_SECRET_LENGTH = 32;
const MUST_CHANGE_SESSION_MAX_AGE_SECONDS = 15 * 60;
const STANDARD_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
const OWNER_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const textEncoder = new TextEncoder();

export type OwnerConfig = {
  slot: OwnerSlot;
  /** Normalized (trimmed, lowercased) email. */
  email: string;
  passwordHash: string;
  mustChangePassword: boolean;
  sessionSecret: string;
};

export type OwnerCatalog = {
  /**
   * Usable owners in slot order. Missing, malformed or duplicate slots are
   * excluded so they fail closed without affecting the other owner.
   */
  owners: OwnerConfig[];
};

export type OwnerSession = {
  slot: OwnerSlot;
  email: string;
  mustChangePassword: boolean;
};

function readEnv(env: Record<string, string | undefined>, name: string): string {
  return (env[name] ?? "").trim();
}

/**
 * Parses one owner slot. Every variable of an enabled slot must be present
 * and well formed; otherwise the slot is excluded (fail closed). An optional
 * slot with all three variables blank is simply absent.
 */
function readOwnerSlot(
  env: Record<string, string | undefined>,
  slot: OwnerSlot,
  sessionSecret: string,
  optional: boolean,
): OwnerConfig | null {
  const names = OWNER_ENV_BY_SLOT[slot];
  const email = readEnv(env, names.email).toLowerCase();
  const passwordHash = readEnv(env, names.passwordHash);
  const mustChangeRaw = readEnv(env, names.mustChangePassword).toLowerCase();

  if (optional && !email && !passwordHash && !mustChangeRaw) return null;

  if (!email || email.length > 254 || !OWNER_EMAIL_PATTERN.test(email)) return null;
  if (!passwordHash || !parsePasswordHash(passwordHash)) return null;
  if (mustChangeRaw !== "true" && mustChangeRaw !== "false") return null;

  return {
    slot,
    email,
    passwordHash,
    mustChangePassword: mustChangeRaw === "true",
    sessionSecret,
  };
}

/**
 * Reads every usable owner. A missing or malformed shared session secret
 * disables sign-in for all owners; any other slot problem excludes only that
 * slot. A duplicate email rejects the optional second owner so an email can
 * never match two owners.
 */
export function readOwnerCatalog(env: Record<string, string | undefined> = process.env): OwnerCatalog {
  const sessionSecret = readEnv(env, OWNER_ENV.sessionSecret);
  if (sessionSecret.length < MIN_SESSION_SECRET_LENGTH) return { owners: [] };

  const owner1 = readOwnerSlot(env, "owner1", sessionSecret, false);
  const owner2 = readOwnerSlot(env, "owner2", sessionSecret, true);

  const owners: OwnerConfig[] = [];
  if (owner1) owners.push(owner1);
  if (owner2 && !owners.some((owner) => owner.email === owner2.email)) owners.push(owner2);

  return { owners };
}

export function isOwnerConfigured(): boolean {
  return readOwnerCatalog().owners.length > 0;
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
  return constantTimeEqualText(bytesToBase64Url(left), bytesToBase64Url(right));
}

export async function verifyOwnerPassword(password: string, encodedHash: string): Promise<boolean> {
  return verifyPasswordHash(password, encodedHash);
}

/**
 * Fingerprint binds a session to its owner slot and that owner's current
 * password hash + must-change flag. Rotating one owner's hash or flag
 * therefore invalidates only that owner's sessions.
 */
async function ownerSessionFingerprint(config: OwnerConfig): Promise<string> {
  const digest = await hmacSha256(
    config.sessionSecret,
    `owner-password|${config.slot}|${config.passwordHash}|${config.mustChangePassword ? "1" : "0"}`,
  );
  return bytesToBase64Url(digest.slice(0, 16));
}

/** Fingerprint used by the pre-owner-2 token format (owner 1 only). */
async function legacyOwner1SessionFingerprint(config: OwnerConfig): Promise<string> {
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
  const slotCode = SLOT_TOKEN_CODE[config.slot];
  const fingerprint = await ownerSessionFingerprint(config);
  const signature = bytesToBase64Url(
    await hmacSha256(
      config.sessionSecret,
      `${SESSION_TOKEN_VERSION}|${slotCode}|${flag}|${expiresAt}|${fingerprint}`,
    ),
  );
  return {
    token: `${SESSION_TOKEN_VERSION}.${slotCode}.${flag}.${expiresAt}.${fingerprint}.${signature}`,
    maxAgeSeconds,
  };
}

async function verifySessionTokenFields(args: {
  owner: OwnerConfig;
  flag: string;
  expiresText: string;
  fingerprint: string;
  signature: string;
  signedMessage: string;
  expectedFingerprint: string;
  now: number;
}): Promise<{ mustChangePassword: boolean } | null> {
  const { owner, flag, expiresText, fingerprint, signature, signedMessage, expectedFingerprint, now } = args;
  if (flag !== "0" && flag !== "1") return null;
  if (!/^\d{1,12}$/.test(expiresText)) return null;
  if (!fingerprint || !signature) return null;

  const expiresAt = Number(expiresText);
  if (!Number.isFinite(expiresAt) || expiresAt * 1000 <= now) return null;

  const expectedSignature = bytesToBase64Url(await hmacSha256(owner.sessionSecret, signedMessage));
  if (!constantTimeEqualText(signature, expectedSignature)) return null;

  if (!constantTimeEqualText(fingerprint, expectedFingerprint)) return null;

  return { mustChangePassword: flag === "1" };
}

export async function verifyOwnerSessionToken(
  token: string,
  owner: OwnerConfig,
  now = Date.now(),
): Promise<{ mustChangePassword: boolean } | null> {
  const parts = token.split(".");

  if (parts.length === 6 && parts[0] === SESSION_TOKEN_VERSION) {
    const [, slotCode, flag, expiresText, fingerprint, signature] = parts as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    if (slotCode !== SLOT_TOKEN_CODE[owner.slot]) return null;
    if (flag !== "0" && flag !== "1") return null;
    if (!fingerprint || !signature) return null;

    return verifySessionTokenFields({
      owner,
      flag,
      expiresText,
      fingerprint,
      signature,
      signedMessage: `${SESSION_TOKEN_VERSION}|${slotCode}|${flag}|${expiresText}|${fingerprint}`,
      expectedFingerprint: await ownerSessionFingerprint(owner),
      now,
    });
  }

  if (parts.length === 5 && parts[0] === LEGACY_OWNER1_TOKEN_VERSION) {
    if (owner.slot !== "owner1") return null;
    const [, flag, expiresText, fingerprint, signature] = parts as [string, string, string, string, string];

    return verifySessionTokenFields({
      owner,
      flag,
      expiresText,
      fingerprint,
      signature,
      signedMessage: `${LEGACY_OWNER1_TOKEN_VERSION}|${flag}|${expiresText}|${fingerprint}`,
      expectedFingerprint: await legacyOwner1SessionFingerprint(owner),
      now,
    });
  }

  return null;
}

/**
 * Resolves an interim owner session from the request cookies. Returns null for
 * anything missing, malformed, expired, rotated or unverifiable — the caller
 * then treats the request as unauthenticated.
 */
export async function resolveOwnerSession(cookieHeader: string | null | undefined): Promise<OwnerSession | null> {
  const token = readCookie(cookieHeader, OWNER_SESSION_COOKIE);
  if (!token) return null;

  const { owners } = readOwnerCatalog();
  if (owners.length === 0) return null;

  for (const owner of owners) {
    const verified = await verifyOwnerSessionToken(token, owner);
    if (verified) {
      return { slot: owner.slot, email: owner.email, mustChangePassword: verified.mustChangePassword };
    }
  }

  return null;
}
