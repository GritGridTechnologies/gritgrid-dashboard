/** Minimal runtime guards used at the backend adapter boundary. */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isRecordArray(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every(isRecord);
}

export function isIdRecordArray(value: unknown): value is Record<string, unknown>[] {
  return isRecordArray(value) && value.every((r) => typeof r.id === "string");
}

export function hasString(r: Record<string, unknown>, key: string): boolean {
  return typeof r[key] === "string";
}
