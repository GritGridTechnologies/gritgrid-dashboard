import { z } from "zod";

/**
 * Shared Zod primitives for runtime validation of backend responses.
 * Optional/free-text fields are lenient (fall back to a safe default) while
 * identifying fields are required, so malformed records are dropped rather
 * than crashing a module page.
 */

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const text = (fallback = "") => z.string().catch(fallback);

export const requiredText = () =>
  z
    .union([z.string(), z.number()])
    .transform((value) => String(value).trim())
    .refine((value) => value.length > 0, "required");

export const requiredId = requiredText;

export const nullableText = () =>
  z
    .union([z.string(), z.number(), z.null()])
    .transform((value) => (value === null ? null : String(value)))
    .catch(null);

export const optionalText = () => z.string().optional().catch(undefined);

export const num = (fallback = 0) =>
  z
    .union([z.number(), z.string()])
    .transform((value) => Number(value))
    .refine((value) => Number.isFinite(value), "finite number")
    .catch(fallback);

export const nullableNum = () =>
  z
    .union([z.number(), z.string(), z.null()])
    .transform((value) => (value === null || value === "" ? null : Number(value)))
    .refine((value) => value === null || Number.isFinite(value), "finite number")
    .catch(null);

export const bool = (fallback = false) =>
  z
    .union([z.boolean(), z.string(), z.number()])
    .transform((value) => value === true || value === "true" || value === 1)
    .catch(fallback);

export const enumOf = <const T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) =>
  z.enum(values).catch(fallback);

function toIso(value: string | number): string {
  if (typeof value === "number") {
    const ms = value > 1e12 ? value : value * 1000;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
  }
  const trimmed = value.trim();
  if (!trimmed) return new Date().toISOString();
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? trimmed : new Date(parsed).toISOString();
}

export const timestamp = () =>
  z
    .union([z.string(), z.number()])
    .transform((value) => toIso(value))
    .catch(() => new Date().toISOString());

export const intInRange = (min: number, max: number, fallback = min) =>
  z
    .union([z.number(), z.string()])
    .transform((value) => Math.trunc(Number(value)))
    .refine((value) => Number.isFinite(value), "finite integer")
    .transform((value) => Math.min(Math.max(value, min), max))
    .catch(fallback);

export const metadataRecord = () => z.record(z.string(), z.unknown()).catch({});

/* ---------- Session / auth ---------- */

export const sessionUserSchema = z.object({
  id: requiredId(),
  email: requiredText(),
  name: text(),
  role: requiredText(),
  title: optionalText(),
});

export const sessionPayloadSchema = z.union([
  z.object({ user: sessionUserSchema }),
  sessionUserSchema,
]);

export type SessionPayload = z.infer<typeof sessionPayloadSchema>;

/* ---------- Health ---------- */

export const healthPayloadSchema = z.object({
  api: z.union([z.string(), z.null()]).optional().catch(undefined),
  status: z.union([z.string(), z.null()]).optional().catch(undefined),
  database: z.union([z.string(), z.null()]).optional().catch(undefined),
  db: z.union([z.string(), z.null()]).optional().catch(undefined),
});

/* ---------- Notifications / search ---------- */

export const notificationSchema = z.object({
  id: requiredId(),
  title: requiredText(),
  detail: text(""),
  href: text("/"),
  tone: enumOf(["warn", "danger", "brand"] as const, "brand"),
  createdAt: timestamp(),
});

export const searchResultSchema = z.object({
  id: requiredId(),
  label: requiredText(),
  sublabel: text(""),
  href: text("/"),
  group: text("Results"),
});

/* ---------- Parse helpers ---------- */

export type ParseOk<T> = { ok: true; data: T; dropped: number };
export type ParseFailure = { ok: false; reason: string };
export type ParseResult<T> = ParseOk<T> | ParseFailure;

function extractArray(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (!isRecord(raw)) return null;
  for (const key of ["data", "items", "results", "records", "rows"]) {
    const candidate = raw[key];
    if (Array.isArray(candidate)) return candidate;
    if (isRecord(candidate)) {
      for (const nestedKey of ["items", "results", "data", "records"]) {
        const nested = candidate[nestedKey];
        if (Array.isArray(nested)) return nested;
      }
    }
  }
  return null;
}

export function parseList<T>(schema: z.ZodType<T>, raw: unknown): ParseResult<T[]> {
  const items = extractArray(raw);
  if (!items) return { ok: false, reason: "Response was not an array or paginated list envelope." };
  const valid: T[] = [];
  let dropped = 0;
  for (const item of items) {
    const parsed = schema.safeParse(item);
    if (parsed.success) valid.push(parsed.data);
    else dropped += 1;
  }
  if (items.length > 0 && valid.length === 0) {
    return { ok: false, reason: "No record in the response matched the expected contract." };
  }
  return { ok: true, data: valid, dropped };
}

export function parseObject<T>(schema: z.ZodType<T>, raw: unknown): ParseResult<T> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "Response did not match the expected contract." };
  return { ok: true, data: parsed.data, dropped: 0 };
}

/**
 * Reads pagination metadata when the backend wraps a list in an envelope.
 * Falls back to local bounds; never trusts unvalidated client values.
 */
export function readEnvelopePagination(raw: unknown): { page: number | null; pageSize: number | null; total: number | null } {
  if (!isRecord(raw)) return { page: null, pageSize: null, total: null };
  const meta = isRecord(raw.pagination) ? raw.pagination : isRecord(raw.meta) ? raw.meta : raw;
  const pick = (keys: string[]) => {
    for (const key of keys) {
      const value = meta[key];
      if (typeof value === "number" && Number.isFinite(value)) return value;
    }
    return null;
  };
  return { page: pick(["page", "currentPage"]), pageSize: pick(["pageSize", "perPage", "limit"]), total: pick(["total", "totalCount", "count"]) };
}
