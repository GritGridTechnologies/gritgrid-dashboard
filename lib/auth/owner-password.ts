/**
 * Owner password hashing shared by the browser-side generator (owner setup and
 * set-password pages) and the server-side verifier. Only Web Crypto is used,
 * so the same format is produced and checked without any dependency.
 *
 * Format: pbkdf2-sha256$600000$<salt base64>$<hash base64>
 *   salt: 16 random bytes, hash: 32 bytes (PBKDF2-HMAC-SHA256, 600,000 iterations)
 */

export const PASSWORD_HASH_ALGORITHM = "pbkdf2-sha256";
export const PASSWORD_HASH_ITERATIONS = 600_000;
export const PASSWORD_HASH_SALT_BYTES = 16;
export const PASSWORD_HASH_BYTES = 32;

export type ParsedPasswordHash = {
  iterations: number;
  salt: Uint8Array;
  hash: Uint8Array;
};

const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const textEncoder = new TextEncoder();

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeBase64(value: string): Uint8Array | null {
  if (value.length === 0 || !BASE64_PATTERN.test(value)) return null;
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index]! ^ b[index]!;
  return difference === 0;
}

export function constantTimeEqualText(a: string, b: string): boolean {
  return constantTimeEqual(textEncoder.encode(a), textEncoder.encode(b));
}

/** Returns null for anything that is not exactly the documented format. */
export function parsePasswordHash(value: string): ParsedPasswordHash | null {
  const parts = value.trim().split("$");
  if (parts.length !== 4) return null;

  const [algorithm, iterationsText, saltText, hashText] = parts;
  if (algorithm !== PASSWORD_HASH_ALGORITHM) return null;
  if (iterationsText !== String(PASSWORD_HASH_ITERATIONS)) return null;

  const salt = decodeBase64(saltText ?? "");
  const hash = decodeBase64(hashText ?? "");
  if (!salt || !hash) return null;
  if (salt.length !== PASSWORD_HASH_SALT_BYTES || hash.length !== PASSWORD_HASH_BYTES) return null;

  return { iterations: PASSWORD_HASH_ITERATIONS, salt, hash };
}

async function derivePasswordBytes(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey("raw", textEncoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    keyMaterial,
    PASSWORD_HASH_BYTES * 8,
  );
  return new Uint8Array(bits);
}

export async function verifyPasswordHash(password: string, encodedHash: string): Promise<boolean> {
  const parsed = parsePasswordHash(encodedHash);
  if (!parsed) return false;
  try {
    const derived = await derivePasswordBytes(password, parsed.salt, parsed.iterations);
    return constantTimeEqual(derived, parsed.hash);
  } catch {
    return false;
  }
}

/** Browser-side generator used by /owner-setup and /set-password. */
export async function generatePasswordHash(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(PASSWORD_HASH_SALT_BYTES));
  const derived = await derivePasswordBytes(password, salt, PASSWORD_HASH_ITERATIONS);
  return `${PASSWORD_HASH_ALGORITHM}$${PASSWORD_HASH_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(derived)}`;
}
