"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useRouter } from "next/navigation";
import { FileText, MessageCircle, ScrollText, X } from "lucide-react";
import type { Inquiry, WaConversation, WaMessage, WaTemplate } from "@/lib/domain/types";
import { Drawer } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { ConversationList } from "./conversation-list";
import { ChatPanel } from "./chat-panel";
import { DetailsContent } from "./details-panel";
import { MessageLogView, TemplatesView } from "./secondary-views";
import { WaIconButton } from "./wa-ui";
import type { WaEndpoints, WaFilter, WaLocalNote, WaView } from "./types";

const VIEWS: { id: WaView; label: string; icon: typeof MessageCircle }[] = [
  { id: "chats", label: "Chats", icon: MessageCircle },
  { id: "templates", label: "Templates", icon: FileText },
  { id: "log", label: "Message log", icon: ScrollText },
];

function toggleInSet(setter: Dispatch<SetStateAction<Set<string>>>, id: string) {
  setter((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
}

export function WhatsAppWorkspace({
  conversations,
  messages,
  templates,
  inquiries,
  canSend,
  permissionMessage,
  preview,
  previewReason,
  endpoints,
  nowIso,
}: {
  conversations: WaConversation[];
  messages: WaMessage[];
  templates: WaTemplate[];
  inquiries: Inquiry[];
  canSend: boolean;
  permissionMessage: string;
  preview: boolean;
  previewReason?: string;
  endpoints: WaEndpoints;
  nowIso: string;
}) {
  const router = useRouter();
  const [view, setView] = useState<WaView>("chats");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<WaFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(conversations[0]?.id ?? null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const [favourites, setFavourites] = useState<Set<string>>(new Set());
  const [pinned, setPinned] = useState<Set<string>>(new Set());
  const [muted, setMuted] = useState<Set<string>>(new Set());
  const [localNotes, setLocalNotes] = useState<Record<string, WaLocalNote[]>>({});

  const [isRefreshing, startRefresh] = useTransition();

  useEffect(() => {
    const desktopMedia = window.matchMedia("(min-width: 1280px)");
    const mobileMedia = window.matchMedia("(max-width: 767px)");
    const update = () => {
      setIsDesktop(desktopMedia.matches);
      setIsMobile(mobileMedia.matches);
    };
    update();
    desktopMedia.addEventListener("change", update);
    mobileMedia.addEventListener("change", update);
    return () => {
      desktopMedia.removeEventListener("change", update);
      mobileMedia.removeEventListener("change", update);
    };
  }, []);

  const messagesByConversation = useMemo(() => {
    const map = new Map<string, WaMessage[]>();
    for (const message of messages) {
      const list = map.get(message.conversationId);
      if (list) list.push(message);
      else map.set(message.conversationId, [message]);
    }
    for (const list of map.values()) list.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    return map;
  }, [messages]);

  const lastMessageByConversation = useMemo(() => {
    const map = new Map<string, WaMessage>();
    for (const [conversationId, list] of messagesByConversation) {
      const last = list[list.length - 1];
      if (last) map.set(conversationId, last);
    }
    return map;
  }, [messagesByConversation]);

  const counts = useMemo(
    () => ({
      total: conversations.length,
      unread: conversations.filter((c) => c.unread > 0).length,
      favourites: conversations.filter((c) => favourites.has(c.id)).length,
    }),
    [conversations, favourites],
  );

  const visibleConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = conversations.filter((c) => {
      if (filter === "unread" && c.unread <= 0) return false;
      if (filter === "favourites" && !favourites.has(c.id)) return false;
      if (filter === "groups") return false;
      if (q) {
        const haystack = `${c.contactName} ${c.phone} ${c.lastMessagePreview} ${c.tags.join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    return filtered.sort((a, b) => {
      const pinnedDelta = Number(pinned.has(b.id)) - Number(pinned.has(a.id));
      if (pinnedDelta !== 0) return pinnedDelta;
      return b.lastMessageAt.localeCompare(a.lastMessageAt);
    });
  }, [conversations, filter, query, favourites, pinned]);

  const selected = useMemo(
    () => conversations.find((c) => c.id === selectedId) ?? null,
    [conversations, selectedId],
  );
  const selectedMessages = selected ? (messagesByConversation.get(selected.id) ?? []) : [];
  const selectedNotes = selected ? (localNotes[selected.id] ?? []) : [];

  const refresh = useCallback(() => {
    startRefresh(() => {
      router.refresh();
    });
  }, [router]);

  const refreshSilently = useCallback(() => {
    router.refresh();
  }, [router]);

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const selectConversation = (id: string) => {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 767px)").matches) setMobileChatOpen(true);
  };

  const backToList = () => {
    setMobileChatOpen(false);
  };

  const toggleDetails = () => {
    if (window.matchMedia("(min-width: 1280px)").matches) setDetailsOpen((v) => !v);
    else setSheetOpen(true);
  };

  const addNote = (conversationId: string, body: string) => {
    const note: WaLocalNote = {
      id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      body,
      at: new Date().toISOString(),
    };
    setLocalNotes((prev) => ({ ...prev, [conversationId]: [note, ...(prev[conversationId] ?? [])] }));
  };

  const showInlineDetails = Boolean(selected) && detailsOpen;
  const gridClass = showInlineDetails
    ? "md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_300px] 2xl:grid-cols-[340px_minmax(0,1fr)_340px]"
    : "md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[340px_minmax(0,1fr)]";

  const detailsProps = selected
    ? {
        conversation: selected,
        messages: selectedMessages,
        inquiries,
        preview,
        previewReason,
        messagesEndpoint: endpoints.messages,
        isFavourite: favourites.has(selected.id),
        isPinned: pinned.has(selected.id),
        isMuted: muted.has(selected.id),
        onToggleFavourite: () => toggleInSet(setFavourites, selected.id),
        onTogglePin: () => toggleInSet(setPinned, selected.id),
        onToggleMute: () => toggleInSet(setMuted, selected.id),
        notes: selectedNotes,
        onAddNote: (body: string) => addNote(selected.id, body),
      }
    : null;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* Secondary view switcher */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="WhatsApp views"
          className="inline-flex flex-wrap items-center gap-0.5 rounded-xl border border-wa-border bg-wa-panel p-1"
        >
          {VIEWS.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            const count = id === "templates" ? templates.length : id === "log" ? messages.length : conversations.length;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setView(id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-wa-panel",
                  active
                    ? "bg-wa-accent/15 text-wa-accent-strong ring-1 ring-inset ring-wa-accent/35"
                    : "text-wa-secondary hover:bg-wa-elevated/70 hover:text-wa-text",
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
                <span
                  className={cn(
                    "rounded px-1 font-mono text-[10px] tabular-nums",
                    active ? "bg-wa-accent/20 text-wa-accent-strong" : "bg-wa-elevated text-wa-muted",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="ml-auto hidden min-w-0 flex-1 truncate text-right text-[11px] text-wa-muted xl:block">
          {preview
            ? "Preview dataset — sample conversations, messages and templates. Sending is locked."
            : "Live backend — data and delivery states come from the WhatsApp endpoints."}
        </p>
      </div>

      {view === "chats" ? (
        <div
          className={cn(
            "grid min-h-0 flex-1 grid-cols-1 overflow-hidden rounded-2xl border border-wa-border bg-wa-chat card-shadow",
            gridClass,
          )}
        >
          {/* Column 1 — conversation list */}
          <div
            className={cn(
              "min-h-0 min-w-0 flex-col border-wa-border md:flex md:border-r",
              selected && mobileChatOpen ? "hidden" : "flex",
            )}
          >
            <ConversationList
              conversations={visibleConversations}
              lastMessageByConversation={lastMessageByConversation}
              query={query}
              onQueryChange={setQuery}
              filter={filter}
              onFilterChange={setFilter}
              selectedId={selectedId}
              onSelect={selectConversation}
              favourites={favourites}
              pinned={pinned}
              muted={muted}
              counts={counts}
              preview={preview}
              previewReason={previewReason}
              loading={isRefreshing}
              onRefresh={refresh}
              nowIso={nowIso}
            />
          </div>

          {/* Column 2 — active chat */}
          <div
            className={cn(
              "min-h-0 min-w-0 flex-col md:flex",
              selected && mobileChatOpen ? "flex" : "hidden",
            )}
          >
            {selected ? (
              <ChatPanel
                key={selected.id}
                conversation={selected}
                messages={selectedMessages}
                templates={templates}
                preview={preview}
                previewReason={previewReason}
                canSend={canSend}
                permissionMessage={permissionMessage}
                detailsExpanded={isDesktop ? detailsOpen : sheetOpen}
                active={mobileChatOpen || !isMobile}
                onBack={backToList}
                onToggleDetails={toggleDetails}
                onOpenTemplates={() => setView("templates")}
                onOpenLog={() => setView("log")}
                onRefresh={refresh}
                onMessageAccepted={refreshSilently}
                nowIso={nowIso}
              />
            ) : (
              <div className="wa-chat-backdrop flex h-full flex-col items-center justify-center px-6 py-10 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-wa-border bg-wa-panel text-wa-accent">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-3 text-sm font-semibold text-wa-text">Select a conversation</h2>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-wa-secondary">
                  Choose a conversation from the list to read the thread, review contact context and open the composer.
                </p>
                {preview ? (
                  <p className="mt-3 rounded-lg border border-wa-accent/25 bg-wa-panel/80 px-3 py-1.5 text-[11px] text-wa-secondary">
                    Preview data — sample conversations
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {/* Column 3 — inline details (desktop only) */}
          {showInlineDetails && detailsProps ? (
            <aside
              aria-label="Customer details"
              className="hidden min-h-0 min-w-0 flex-col border-l border-wa-border bg-wa-panel xl:flex"
            >
              <div className="flex h-15 shrink-0 items-center justify-between gap-2 border-b border-wa-border px-4">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold tracking-tight text-wa-text">Customer details</h2>
                  <p className="truncate text-[11px] text-wa-secondary">Context from linked dashboard records</p>
                </div>
                <WaIconButton label="Close customer details" onClick={() => setDetailsOpen(false)} className="h-8 w-8">
                  <X className="h-4 w-4" aria-hidden="true" />
                </WaIconButton>
              </div>
              <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
                <DetailsContent {...detailsProps} />
              </div>
            </aside>
          ) : null}
        </div>
      ) : null}

      {view === "templates" ? (
        <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-wa-border bg-wa-chat card-shadow">
          <TemplatesView templates={templates} preview={preview} previewReason={previewReason} />
        </div>
      ) : null}

      {view === "log" ? (
        <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-wa-border bg-wa-chat card-shadow">
          <MessageLogView messages={messages} conversations={conversations} preview={preview} previewReason={previewReason} />
        </div>
      ) : null}

      {/* Details sheet for tablet and mobile */}
      {sheetOpen && selected && detailsProps ? (
        <Drawer
          open={sheetOpen}
          onClose={closeSheet}
          title="Customer details"
          description={`${selected.contactName} · ${selected.phone || "no phone number"}`}
          width="max-w-sm"
        >
          <div className="-mx-5 -my-5">
            <DetailsContent {...detailsProps} />
          </div>
        </Drawer>
      ) : null}
    </div>
  );
}
