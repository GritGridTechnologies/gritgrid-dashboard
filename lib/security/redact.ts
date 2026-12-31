const SENSITIVE_KEY = /(token|secret|password|passcode|authorization|cookie|api[-_]?key|credential|session|otp|pin)/i;

const REDACTED = "[redacted]";

export function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY.test(key);
}

/** Deep-redacts values whose keys look like credentials. Never throws on cycles. */
export function redactValue<T>(input: T, depth = 0, seen = new WeakSet<object>()): unknown {
  if (depth > 8) return "[truncated]";
  if (input === null || input === undefined) return input;
  if (typeof input === "string") return redactString(input);
  if (typeof input !== "object") return input;
  if (seen.has(input as object)) return "[circular]";
  seen.add(input as object);

  if (Array.isArray(input)) {
    return input.slice(0, 50).map((item) => redactValue(item, depth + 1, seen));
  }

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (isSensitiveKey(key)) {
      out[key] = REDACTED;
    } else {
      out[key] = redactValue(value, depth + 1, seen);
    }
  }
  return out;
}

/** Strips bearer tokens and obvious key=value secrets out of free text. */
export function redactString(value: string): string {
  return value
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, `Bearer ${REDACTED}`)
    .replace(/\b(EA[A-Za-z0-9]{20,})\b/g, REDACTED)
    .replace(/\b(sk|pk|rk)_[A-Za-z0-9]{8,}\b/g, REDACTED)
    .replace(/((?:token|secret|password|api[_-]?key)\s*[=:]\s*)([^\s,;]+)/gi, `$1${REDACTED}`);
}

export function maskPhone(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  if (digits.length < 6) return "••••";
  return `${value.startsWith("+") ? "+" : ""}${digits.slice(0, 2)}••••••${digits.slice(-2)}`;
}

export function maskEmail(value: string): string {
  const [local, domain] = value.split("@");
  if (!local || !domain) return "••••";
  return `${local.slice(0, 1)}•••@${domain}`;
}
