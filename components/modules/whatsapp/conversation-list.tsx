"use client";

import { useMemo } from "react";
import {
  BellOff,
  FlaskConical,
  MessageSquareDashed,
  Pin,
  RefreshCw,
  Search,
  Star,
  X,
} from "lucide-react";
import type { WaConversation, WaMessage } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { DeliveryTicks, WaIconButton } from "./wa-ui";
import type { WaFilter } from "./types";
import { formatListStamp } from "./wa-utils";

const FILTERS: { id: WaFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "favourites", label: "Favourites" },
  { id: "groups", label: "Groups" },
];

function ListSkeleton() {
  return (
    <ul aria-hidden="true" className="divide-y divide-wa-border/70">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i} className="flex items-start gap-3 px-3 py-3">
          <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-wa-elevated" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="h-3 w-28 animate-pulse rounded bg-wa-elevated" />
              <div className="h-2.5 w-9 animate-pulse rounded bg-wa-elevated/80" />
            </div>
            <div className="h-2.5 w-full animate-pulse rounded bg-wa-elevated/70" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ConversationList({
  conversations,
  lastMessageByConversation,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  selectedId,
  onSelect,
  favourites,
  pinned,
  muted,
  counts,
  preview,
  previewReason,
  loading,
  onRefresh,
  nowIso,
}: {
  conversations: WaConversation[];
  lastMessageByConversation: Map<string, WaMessage>;
  query: string;
  onQueryChange: (value: string) => void;
  filter: WaFilter;
  onFilterChange: (filter: WaFilter) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  favourites: Set<string>;
  pinned: Set<string>;
  muted: Set<string>;
  counts: { total: number; unread: number; favourites: number };
  preview: boolean;
  previewReason?: string;
  loading: boolean;
  onRefresh: () => void;
  nowIso: string;
}) {
  const hasActiveFilter = query.trim().length > 0 || filter !== "all";

  const emptyCopy = useMemo(() => {
    if (query.trim()) {
      return {
        title: "No conversations match your search",
        description: `Nothing matches “${query.trim()}” in names, phone numbers or last-message previews.`,
      };
    }
    if (filter === "unread") {
      return { title: "No unread conversations", description: "Every conversation currently has zero unread messages." };
    }
    if (filter === "favourites") {
      return {
        title: "No favourites in this session",
        description: "Favourite a conversation from its details panel to pin it here. Favourites are kept in this browser session only.",
      };
    }
    return { title: "No conversations available", description: "The WhatsApp data source returned no conversations." };
  }, [filter, query]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-wa-sidebar">
      <div className="shrink-0 border-b border-wa-border px-3 pb-3 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold tracking-tight text-wa-text">WhatsApp</h2>
              {preview ? (
                <span
                  title={previewReason ?? "Backend endpoints are not available; showing clearly labelled preview data."}
                  className="inline-flex items-center gap-1 rounded-md border border-wa-accent/35 bg-wa-accent/12 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-wa-accent-strong"
                >
                  <FlaskConical className="h-3 w-3" aria-hidden="true" />
                  Preview data
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-success/25 bg-success-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                  Connected
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-wa-secondary">
              {preview ? "Not connected — showing sample conversations" : `${counts.total} conversation${counts.total === 1 ? "" : "s"} from the backend`}
            </p>
          </div>
          <WaIconButton
            label="Refresh conversations"
            onClick={onRefresh}
            disabled={loading}
            className="h-8 w-8"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden="true" />
          </WaIconButton>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-wa-muted" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search conversations by name, phone or last message"
            placeholder="Search name, phone or message"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            className="h-9 w-full rounded-lg border border-wa-border bg-wa-chat/80 pl-8 pr-8 text-sm text-wa-text placeholder:text-wa-muted transition-colors hover:border-wa-border-strong focus:border-wa-accent focus:outline-none focus:ring-2 focus:ring-wa-accent/35 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-wa-muted transition-colors hover:bg-wa-elevated hover:text-wa-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter conversations">
          {FILTERS.map(({ id, label }) => {
            const isGroups = id === "groups";
            const active = filter === id;
            const count = id === "all" ? counts.total : id === "unread" ? counts.unread : id === "favourites" ? counts.favourites : null;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                disabled={isGroups}
                title={
                  isGroups
                    ? "Groups are not supported — the conversation contract has no group field."
                    : id === "favourites"
                      ? "Favourites are stored in this browser session only."
                      : undefined
                }
                onClick={() => onFilterChange(id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-wa-sidebar",
                  active
                    ? "border-wa-accent bg-wa-accent text-wa-bg"
                    : "border-wa-border bg-wa-elevated/50 text-wa-secondary hover:border-wa-border-strong hover:bg-wa-elevated hover:text-wa-text",
                  isGroups && "cursor-not-allowed border-dashed opacity-50 hover:border-wa-border hover:bg-wa-elevated/50 hover:text-wa-secondary",
                )}
              >
                {label}
                {count !== null ? (
                  <span className={cn("font-mono text-[10px] tabular-nums", active ? "text-wa-bg/80" : "text-wa-muted")}>
                    {count}
                    {id === "favourites" ? <span className="sr-only"> (session only)</span> : null}
                  </span>
                ) : (
                  <span className="sr-only"> (not supported)</span>
                )}
              </button>
            );
          })}
        </div>
        {filter === "favourites" ? (
          <p className="mt-2 text-[10px] leading-relaxed text-wa-muted">Favourites are kept in this browser session only — no backend endpoint persists them.</p>
        ) : null}
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div aria-busy="true" aria-label="Loading conversations">
            <ListSkeleton />
          </div>
        ) : conversations.length === 0 ? (
          <div role="status" className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-wa-border bg-wa-elevated text-wa-accent">
              <MessageSquareDashed className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-sm font-semibold text-wa-text">{emptyCopy.title}</h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-wa-secondary">{emptyCopy.description}</p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={() => {
                  onQueryChange("");
                  onFilterChange("all");
                }}
                className="mt-4 inline-flex h-8 items-center rounded-lg border border-wa-border bg-wa-elevated px-3 text-xs font-semibold text-wa-text transition-colors hover:border-wa-accent/50 hover:text-wa-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
              >
                Clear search and filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onRefresh}
                className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg border border-wa-border bg-wa-elevated px-3 text-xs font-semibold text-wa-text transition-colors hover:border-wa-accent/50 hover:text-wa-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            )}
          </div>
        ) : (
          <ul aria-label="Conversations" className="divide-y divide-wa-border/60">
            {conversations.map((c) => {
              const selected = c.id === selectedId;
              const last = lastMessageByConversation.get(c.id);
              const showTicks = last && last.direction === "outbound";
              const isFavourite = favourites.has(c.id);
              const isPinned = pinned.has(c.id);
              const isMuted = muted.has(c.id);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    aria-current={selected ? "true" : undefined}
                    className={cn(
                      "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lavender",
                      selected
                        ? "bg-wa-accent/12 shadow-[inset_3px_0_0_var(--color-wa-accent)]"
                        : "hover:bg-wa-elevated/45",
                    )}
                  >
                    <Avatar name={c.contactName} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-sm text-wa-text", c.unread > 0 ? "font-semibold" : "font-medium")}>
                          {c.contactName}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 font-mono text-[10px]",
                            c.unread > 0 ? "text-wa-accent-strong" : "text-wa-muted",
                          )}
                        >
                          {formatListStamp(c.lastMessageAt, nowIso)}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5">
                        {showTicks && last ? <DeliveryTicks status={last.status} /> : null}
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-xs",
                            c.unread > 0 ? "font-medium text-wa-text/90" : "text-wa-secondary",
                          )}
                        >
                          {c.lastMessagePreview || "No messages yet"}
                        </span>
                        {isFavourite ? (
                          <Star className="h-3 w-3 shrink-0 fill-wa-accent text-wa-accent" aria-label="Favourite (session only)" />
                        ) : null}
                        {isPinned ? <Pin className="h-3 w-3 shrink-0 text-wa-accent" aria-label="Pinned (session only)" /> : null}
                        {isMuted ? <BellOff className="h-3 w-3 shrink-0 text-wa-muted" aria-label="Muted (session only)" /> : null}
                        {c.unread > 0 ? (
                          <span
                            aria-label={`${c.unread} unread message${c.unread === 1 ? "" : "s"} (read-only)`}
                            className="flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-wa-accent px-1 font-mono text-[10px] font-semibold leading-none text-wa-bg"
                          >
                            {c.unread > 99 ? "99+" : c.unread}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
