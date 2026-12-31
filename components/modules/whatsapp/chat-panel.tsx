"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileText,
  FlaskConical,
  Lock,
  MoreVertical,
  PanelRight,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { WaConversation, WaMessage, WaTemplate } from "@/lib/domain/types";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/form";
import { cn, titleCase } from "@/lib/utils";
import { ChatComposer } from "./chat-composer";
import { DeliveryTicks, WaIconButton } from "./wa-ui";
import { dayKey, dayLabel, escapeRegExp, formatLongDateTime, formatWaTime } from "./wa-utils";

const CONVERSATION_TONE: Record<WaConversation["status"], BadgeTone> = {
  open: "purple",
  pending: "warn",
  resolved: "neutral",
};

type ThreadItem =
  | { type: "date"; key: string; label: string }
  | { type: "message"; message: WaMessage; matchIndex: number | null };

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(query)})`, "gi"));
  const lower = query.toLowerCase();
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === lower ? (
          <mark key={i} className="rounded-sm bg-wa-accent/40 px-0.5 text-wa-text">
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function MenuItem({
  onSelect,
  icon,
  children,
  disabled,
  hint,
}: {
  onSelect?: () => void;
  icon: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      title={hint}
      onClick={onSelect}
      className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-wa-text transition-colors hover:bg-wa-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender disabled:cursor-not-allowed disabled:text-wa-muted disabled:hover:bg-transparent"
    >
      <span className="mt-0.5 shrink-0 text-wa-secondary" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-medium">{children}</span>
        {hint ? <span className="mt-0.5 block text-[10px] leading-relaxed text-wa-muted">{hint}</span> : null}
      </span>
    </button>
  );
}

export function ChatPanel({
  conversation,
  messages,
  templates,
  preview,
  previewReason,
  canSend,
  permissionMessage,
  detailsExpanded,
  active,
  onBack,
  onToggleDetails,
  onOpenTemplates,
  onOpenLog,
  onRefresh,
  onMessageAccepted,
  nowIso,
}: {
  conversation: WaConversation;
  messages: WaMessage[];
  templates: WaTemplate[];
  preview: boolean;
  previewReason?: string;
  canSend: boolean;
  permissionMessage: string;
  detailsExpanded: boolean;
  active: boolean;
  onBack: () => void;
  onToggleDetails: () => void;
  onOpenTemplates: () => void;
  onOpenLog: () => void;
  onRefresh: () => void;
  onMessageAccepted: () => void;
  nowIso: string;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatch, setActiveMatch] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showJump, setShowJump] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const nearBottomRef = useRef(true);

  const sorted = useMemo(() => [...messages].sort((a, b) => a.timestamp.localeCompare(b.timestamp)), [messages]);

  const normalisedQuery = searchQuery.trim().toLowerCase();
  const matchIds = useMemo(
    () => (normalisedQuery ? sorted.filter((m) => m.body.toLowerCase().includes(normalisedQuery)).map((m) => m.id) : []),
    [sorted, normalisedQuery],
  );

  const items = useMemo<ThreadItem[]>(() => {
    const out: ThreadItem[] = [];
    let previousDay: string | null = null;
    for (const message of sorted) {
      const key = dayKey(message.timestamp);
      if (key !== previousDay) {
        out.push({ type: "date", key: `${key}-${out.length}`, label: dayLabel(message.timestamp, nowIso) });
        previousDay = key;
      }
      const idx = normalisedQuery ? matchIds.indexOf(message.id) : -1;
      out.push({ type: "message", message, matchIndex: idx >= 0 ? idx : null });
    }
    return out;
  }, [sorted, matchIds, normalisedQuery, nowIso]);

  useEffect(() => {
    if (!active) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    nearBottomRef.current = true;
    setShowJump(false);
  }, [active]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && nearBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [sorted.length]);

  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen || matchIds.length === 0) return;
    const root = scrollRef.current;
    const target = root?.querySelector<HTMLElement>(`[data-wa-match-index="${activeMatch}"]`);
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeMatch, matchIds, searchOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const clampActive = (index: number, length: number) => (length === 0 ? 0 : ((index % length) + length) % length);

  const changeQuery = (value: string) => {
    setSearchQuery(value);
    setActiveMatch(0);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
    setActiveMatch(0);
  };

  const stepMatch = (direction: 1 | -1) => {
    if (matchIds.length === 0) return;
    setActiveMatch((current) => clampActive(current + direction, matchIds.length));
  };

  const scrollToLatest = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    nearBottomRef.current = distance < 120;
    setShowJump(distance > 180);
  };

  const openSearchFromMenu = () => {
    setMenuOpen(false);
    setSearchOpen(true);
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-wa-chat">
      {/* Chat header */}
      <header className="flex h-15 shrink-0 items-center gap-2 border-b border-wa-border bg-wa-panel px-2 sm:gap-3 sm:px-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-wa-secondary transition-colors hover:bg-wa-elevated hover:text-wa-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender md:hidden"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <Avatar name={conversation.contactName} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold tracking-tight text-wa-text">{conversation.contactName}</h2>
            <Badge tone={CONVERSATION_TONE[conversation.status]}>{titleCase(conversation.status)}</Badge>
          </div>
          <p className="truncate text-[11px] text-wa-secondary">
            <span className="font-mono">{conversation.phone || "Phone not provided"}</span>
            {conversation.assignedTo ? ` · Assigned to ${conversation.assignedTo}` : " · Unassigned"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <WaIconButton
            label={searchOpen ? "Close in-chat search" : "Search in chat"}
            pressed={searchOpen}
            onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
            className="h-8 w-8"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </WaIconButton>
          <WaIconButton
            label={detailsExpanded ? "Hide customer details" : "Show customer details"}
            pressed={detailsExpanded}
            expanded={detailsExpanded}
            onClick={onToggleDetails}
            className="h-8 w-8"
          >
            <PanelRight className="h-4 w-4" aria-hidden="true" />
          </WaIconButton>
          <div className="relative" ref={menuRef}>
            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Conversation options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className={cn(
                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-wa-secondary transition-colors hover:bg-wa-elevated hover:text-wa-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-wa-panel",
                menuOpen && "bg-wa-elevated text-wa-text",
              )}
            >
              <MoreVertical className="h-4 w-4" aria-hidden="true" />
            </button>
            {menuOpen ? (
              <div
                role="menu"
                aria-label="Conversation options"
                className="absolute right-0 top-10 z-30 w-64 rounded-xl border border-wa-border bg-wa-panel p-1 shadow-pop"
              >
                <MenuItem icon={<Search className="h-3.5 w-3.5" />} onSelect={openSearchFromMenu}>
                  Search in chat
                </MenuItem>
                <MenuItem
                  icon={<PanelRight className="h-3.5 w-3.5" />}
                  onSelect={() => {
                    setMenuOpen(false);
                    onToggleDetails();
                  }}
                >
                  Customer details
                </MenuItem>
                <MenuItem
                  icon={<FileText className="h-3.5 w-3.5" />}
                  onSelect={() => {
                    setMenuOpen(false);
                    onOpenLog();
                  }}
                >
                  View message log
                </MenuItem>
                <MenuItem
                  icon={<FileText className="h-3.5 w-3.5" />}
                  onSelect={() => {
                    setMenuOpen(false);
                    onOpenTemplates();
                  }}
                >
                  View templates
                </MenuItem>
                <MenuItem
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                  onSelect={() => {
                    setMenuOpen(false);
                    onRefresh();
                  }}
                >
                  Refresh data
                </MenuItem>
                <div className="my-1 h-px bg-wa-border" role="separator" />
                <MenuItem
                  icon={<Lock className="h-3.5 w-3.5" />}
                  disabled
                  hint="Not supported — the WhatsApp contract has no mark-as-read endpoint."
                >
                  Mark as read
                </MenuItem>
                <MenuItem
                  icon={<Lock className="h-3.5 w-3.5" />}
                  disabled
                  hint="Not supported — the WhatsApp contract has no assignment endpoint."
                >
                  Assign agent
                </MenuItem>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* In-chat search */}
      {searchOpen ? (
        <div className="shrink-0 border-b border-wa-border bg-wa-panel/95">
          <div className="flex items-center gap-1.5 px-2.5 py-2 sm:px-4">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-wa-muted" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search messages in this conversation"
                placeholder="Search messages in this chat"
                value={searchQuery}
                onChange={(e) => changeQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    stepMatch(e.shiftKey ? -1 : 1);
                  }
                  if (e.key === "Escape") closeSearch();
                }}
                className="h-8 w-full rounded-lg border border-wa-border bg-wa-chat/80 pl-8 pr-8 text-xs text-wa-text placeholder:text-wa-muted focus:border-wa-accent focus:outline-none focus:ring-2 focus:ring-wa-accent/35 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear message search"
                  onClick={() => changeQuery("")}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-wa-muted hover:bg-wa-elevated hover:text-wa-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <span aria-live="polite" className="w-10 shrink-0 text-center font-mono text-[11px] tabular-nums text-wa-secondary">
              {normalisedQuery ? (matchIds.length > 0 ? `${activeMatch + 1}/${matchIds.length}` : "0/0") : ""}
            </span>
            <WaIconButton label="Previous match" onClick={() => stepMatch(-1)} disabled={matchIds.length === 0} className="h-8 w-8">
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </WaIconButton>
            <WaIconButton label="Next match" onClick={() => stepMatch(1)} disabled={matchIds.length === 0} className="h-8 w-8">
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </WaIconButton>
            <WaIconButton label="Close in-chat search" onClick={closeSearch} className="h-8 w-8">
              <X className="h-4 w-4" aria-hidden="true" />
            </WaIconButton>
          </div>
          {normalisedQuery && matchIds.length === 0 ? (
            <p className="border-t border-wa-border/60 px-4 py-1.5 text-[11px] text-wa-secondary">
              No messages in this conversation match “{searchQuery.trim()}”.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Thread */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          role="region"
          aria-label={`Message thread with ${conversation.contactName}`}
          tabIndex={0}
          className="wa-chat-backdrop scroll-thin h-full overflow-y-auto px-3 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-wa-accent/60 sm:px-5"
        >
          {preview ? (
            <div className="mx-auto mb-4 flex w-fit max-w-full items-start gap-2 rounded-xl border border-wa-accent/25 bg-wa-panel/85 px-3 py-2 text-[11px] leading-relaxed text-wa-secondary shadow-card">
              <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wa-accent" aria-hidden="true" />
              <span title={previewReason}>
                <span className="font-semibold text-wa-accent-strong">Preview data</span> — sample messages and delivery states, not
                real WhatsApp traffic.
              </span>
            </div>
          ) : null}

          {items.length === 0 ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center px-6 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-wa-border bg-wa-panel text-wa-accent">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-wa-text">No messages recorded</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-wa-secondary">
                This conversation has no messages in the current data source. Nothing is inferred or filled in.
              </p>
            </div>
          ) : (
            <ol className="space-y-1.5" aria-label="Messages">
              {items.map((item) => {
                if (item.type === "date") {
                  return (
                    <li key={item.key} className="flex justify-center py-2">
                      <span className="rounded-lg border border-wa-border/70 bg-wa-panel/90 px-2.5 py-1 text-[11px] font-medium text-wa-secondary shadow-card">
                        {item.label}
                      </span>
                    </li>
                  );
                }
                const m = item.message;
                const outbound = m.direction === "outbound";
                const isActiveMatch = item.matchIndex !== null && item.matchIndex === activeMatch;
                return (
                  <li
                    key={m.id}
                    data-wa-message-id={m.id}
                    data-wa-match-index={item.matchIndex !== null ? item.matchIndex : undefined}
                    className={cn("flex py-0.5", outbound ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-[0_1px_2px_rgba(6,4,12,0.35)] sm:max-w-[76%]",
                        outbound
                          ? "rounded-br-md bg-wa-outgoing text-wa-text"
                          : "rounded-bl-md border border-wa-border/70 bg-wa-incoming text-wa-text",
                        isActiveMatch && "ring-2 ring-wa-accent ring-offset-2 ring-offset-wa-chat",
                      )}
                    >
                      {m.templateName ? (
                        <p
                          className={cn(
                            "mb-1.5 inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px]",
                            outbound ? "bg-wa-bg/25 text-wa-text/90" : "bg-wa-bg/35 text-wa-secondary",
                          )}
                        >
                          <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">Template · {m.templateName}</span>
                        </p>
                      ) : null}
                      <p className="whitespace-pre-wrap break-words">
                        <HighlightedText text={m.body} query={searchOpen ? searchQuery.trim() : ""} />
                      </p>
                      <div
                        className={cn(
                          "mt-1 flex items-center justify-end gap-1.5 text-[10px] leading-none",
                          outbound ? "text-wa-text/80" : "text-wa-muted",
                        )}
                      >
                        <time dateTime={m.timestamp} title={formatLongDateTime(m.timestamp)} className="font-mono">
                          {formatWaTime(m.timestamp)}
                        </time>
                        {outbound ? <DeliveryTicks status={m.status} onOutgoing /> : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {showJump ? (
          <button
            type="button"
            onClick={scrollToLatest}
            className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-wa-border-strong bg-wa-panel/95 px-3 text-[11px] font-semibold text-wa-text shadow-pop backdrop-blur transition-colors hover:border-wa-accent/60 hover:text-wa-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender sm:right-5"
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            Jump to latest
          </button>
        ) : null}
      </div>

      {/* Composer */}
      <ChatComposer
        conversation={conversation}
        templates={templates}
        canSend={canSend}
        permissionMessage={permissionMessage}
        preview={preview}
        onAccepted={onMessageAccepted}
      />
    </div>
  );
}
