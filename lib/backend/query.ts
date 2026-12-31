/**
 * Pagination and query-string helpers shared by service clients and routes.
 * Bounds are always clamped server-side before forwarding to the backend.
 */
export type QueryValue = string | number | boolean | string[] | undefined | null;

export const PAGINATION_LIMITS = { defaultPage: 1, defaultPageSize: 25, maxPageSize: 100 } as const;

export type PaginationInput = { page?: number; pageSize?: number };

export type Pagination = { page: number; pageSize: number; offset: number };

export function normalizePagination(input: PaginationInput = {}): Pagination {
  const rawPage = Number.isFinite(input.page) ? Math.trunc(input.page as number) : PAGINATION_LIMITS.defaultPage;
  const rawSize = Number.isFinite(input.pageSize) ? Math.trunc(input.pageSize as number) : PAGINATION_LIMITS.defaultPageSize;
  const page = Math.min(Math.max(rawPage, 1), 100_000);
  const pageSize = Math.min(Math.max(rawSize, 1), PAGINATION_LIMITS.maxPageSize);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function buildSearchParams(values: Record<string, QueryValue>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item) params.append(key, item);
      }
    } else {
      params.set(key, String(value));
    }
  }
  return params;
}

export function withQuery(path: string, values: Record<string, QueryValue>): string {
  const query = buildSearchParams(values).toString();
  return query ? `${path}?${query}` : path;
}

export function parseBoundedInt(value: string | null | undefined, opts: { min: number; max: number; fallback: number }): number {
  if (value === null || value === undefined || value.trim() === "") return opts.fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return opts.fallback;
  return Math.min(Math.max(parsed, opts.min), opts.max);
}
