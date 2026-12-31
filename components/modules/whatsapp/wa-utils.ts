const TIME_ZONE = "Asia/Kolkata";

const timeFmt = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TIME_ZONE,
});

const dayFmt = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const dayKeyFmt = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

const shortDayFmt = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  timeZone: TIME_ZONE,
});

function toDate(value: string): Date | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function normalisePhone(value: string): string {
  return value.replace(/[\s\-().]/g, "");
}

export function isE164(value: string): boolean {
  return /^\+?[1-9]\d{7,14}$/.test(normalisePhone(value));
}

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function samePhone(a: string, b: string): boolean {
  const left = phoneDigits(a);
  const right = phoneDigits(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.length >= 10 && right.length >= 10) return left.slice(-10) === right.slice(-10);
  return false;
}

export function renderTemplate(body: string, values: string[]): string {
  return body.replace(/\{\{(\d+)\}\}/g, (match, index: string) => {
    const value = values[Number(index) - 1];
    return value && value.trim() ? value.trim() : match;
  });
}

export function hasUnresolvedVariables(rendered: string): boolean {
  return /\{\{\d+\}\}/.test(rendered);
}

export function formatWaTime(value: string): string {
  const d = toDate(value);
  return d ? timeFmt.format(d) : "—";
}

export function formatListStamp(value: string, nowIso: string): string {
  const d = toDate(value);
  if (!d) return "—";
  const key = dayKeyFmt.format(d);
  const today = dayKeyFmt.format(new Date(nowIso));
  if (key === today) return timeFmt.format(d);
  const yesterdayDate = new Date(nowIso);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  if (key === dayKeyFmt.format(yesterdayDate)) return "Yesterday";
  return shortDayFmt.format(d);
}

export function dayKey(value: string): string {
  const d = toDate(value);
  return d ? dayKeyFmt.format(d) : "unknown";
}

export function dayLabel(value: string, nowIso: string): string {
  const d = toDate(value);
  if (!d) return "Unknown date";
  const key = dayKeyFmt.format(d);
  const now = new Date(nowIso);
  if (key === dayKeyFmt.format(now)) return "Today";
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  if (key === dayKeyFmt.format(yesterdayDate)) return "Yesterday";
  return dayFmt.format(d);
}

export function formatLongDateTime(value: string): string {
  const parts = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TIME_ZONE,
  }).formatToParts(toDate(value) ?? new Date(0));
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("day")} ${pick("month")} ${pick("year")}, ${pick("hour")}:${pick("minute")}`;
}

export function messageStatusLabel(status: string): string {
  switch (status) {
    case "queued":
      return "Queued";
    case "sent":
      return "Sent";
    case "delivered":
      return "Delivered";
    case "read":
      return "Read";
    case "failed":
      return "Failed";
    default:
      return "Unknown";
  }
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
