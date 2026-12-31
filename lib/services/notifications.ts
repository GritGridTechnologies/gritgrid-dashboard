import "server-only";
import { cache } from "react";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { notificationSchema, parseList, searchResultSchema } from "@/lib/contracts/common";
import { readModule } from "@/lib/services/read";
import type { Sourced } from "@/lib/services/types";

export type BackendNotification = {
  id: string;
  title: string;
  detail: string;
  href: string;
  tone: "warn" | "danger" | "brand";
  createdAt: string;
};

/**
 * Notifications client. The backend endpoint `/api/notifications` is a
 * proposed contract (currently 404). The shell derives attention items from
 * module data until it exists; those carry the provenance of their sources.
 */
export const getNotifications = cache(async (): Promise<Sourced<BackendNotification[]>> =>
  readModule<BackendNotification[]>({
    endpoint: ENDPOINTS.notifications,
    capability: "notifications:view",
    contract: (raw) => parseList(notificationSchema, raw),
    fallback: () => [],
    schemaNote: "array of notifications with id, title, detail, href, tone",
  }),
);

export type GlobalSearchResult = {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  group: string;
};

/**
 * Global search client. Probes `GET /api/search?q=`; when unavailable the
 * caller receives a preview-fallback signal and searches the locally indexed
 * workspace records instead (never pretending they are backend results).
 */
export const searchBackend = cache(async (query: string): Promise<Sourced<GlobalSearchResult[]>> =>
  readModule<GlobalSearchResult[]>({
    endpoint: ENDPOINTS.search,
    capability: "dashboard:view",
    searchParams: { q: query.slice(0, 120) },
    contract: (raw) => parseList(searchResultSchema, raw),
    fallback: () => [],
    schemaNote: "array of search results with id, label, href, group",
  }),
);
