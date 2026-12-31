"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  BellOff,
  ExternalLink,
  FlaskConical,
  FolderKanban,
  Info,
  Link2,
  Lock,
  Pin,
  Star,
  StickyNote,
  UserCheck,
} from "lucide-react";
import type { Inquiry, WaConversation, WaMessage } from "@/lib/domain/types";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/form";
import { INQUIRY_STATUS_TONE } from "@/lib/ui/tones";
import { cn, titleCase } from "@/lib/utils";
import type { WaLocalNote } from "./types";
import { formatLongDateTime, samePhone } from "./wa-utils";

function Section({
  title,
  icon,
  children,
  action,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="border-t border-wa-border px-4 py-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-wa-secondary">
          {icon ? (
            <span className="text-wa-accent" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function ToggleAction({
  active,
  onToggle,
  label,
  activeLabel,
  icon,
}: {
  active: boolean;
  onToggle: () => void;
  label: string;
  activeLabel: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title="Session only — not saved to the backend"
      onClick={onToggle}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-wa-panel",
        active
          ? "border-wa-accent/50 bg-wa-accent/15 text-wa-accent-strong"
          : "border-wa-border bg-wa-chat/60 text-wa-secondary hover:border-wa-border-strong hover:text-wa-text",
      )}
    >
      <span aria-hidden="true">{icon}</span>
      {active ? activeLabel : label}
    </button>
  );
}

export function DetailsContent({
  conversation,
  messages,
  inquiries,
  preview,
  previewReason,
  messagesEndpoint,
  isFavourite,
  isPinned,
  isMuted,
  onToggleFavourite,
  onTogglePin,
  onToggleMute,
  notes,
  onAddNote,
}: {
  conversation: WaConversation;
  messages: WaMessage[];
  inquiries: Inquiry[];
  preview: boolean;
  previewReason?: string;
  messagesEndpoint: string;
  isFavourite: boolean;
  isPinned: boolean;
  isMuted: boolean;
  onToggleFavourite: () => void;
  onTogglePin: () => void;
  onToggleMute: () => void;
  notes: WaLocalNote[];
  onAddNote: (body: string) => void;
}) {
  const [noteDraft, setNoteDraft] = useState("");

  const linkedInquiries = useMemo(
    () => inquiries.filter((inquiry) => samePhone(inquiry.phone, conversation.phone)),
    [inquiries, conversation.phone],
  );

  const stats = useMemo(() => {
    const inbound = messages.filter((m) => m.direction === "inbound").length;
    const outbound = messages.length - inbound;
    const failed = messages.filter((m) => m.direction === "outbound" && m.status === "failed").length;
    const last = [...messages].sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0] ?? null;
    return { total: messages.length, inbound, outbound, failed, last };
  }, [messages]);

  const submitNote = () => {
    const body = noteDraft.trim();
    if (!body) return;
    onAddNote(body);
    setNoteDraft("");
  };

  return (
    <div className="text-sm">
      {/* Identity */}
      <div className="px-4 pb-3.5 pt-4">
        <div className="flex items-start gap-3">
          <Avatar name={conversation.contactName} size="lg" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-semibold tracking-tight text-wa-text">{conversation.contactName}</h3>
            <p className="mt-0.5 font-mono text-xs text-wa-secondary">{conversation.phone || "Phone not provided"}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge tone={conversation.status === "open" ? "purple" : conversation.status === "pending" ? "warn" : "neutral"}>
                {titleCase(conversation.status)}
              </Badge>
              {conversation.tags.length === 0 ? (
                <span className="text-[11px] text-wa-muted">No tags</span>
              ) : (
                conversation.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-md border border-wa-border bg-wa-chat/60 px-1.5 py-0.5 text-[10px] font-medium text-wa-secondary"
                  >
                    {tag}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-1.5" role="group" aria-label="Session-only conversation controls">
          <ToggleAction
            active={isFavourite}
            onToggle={onToggleFavourite}
            label="Favourite"
            activeLabel="Favourited"
            icon={<Star className={cn("h-3.5 w-3.5", isFavourite && "fill-wa-accent")} />}
          />
          <ToggleAction
            active={isPinned}
            onToggle={onTogglePin}
            label="Pin"
            activeLabel="Pinned"
            icon={<Pin className="h-3.5 w-3.5" />}
          />
          <ToggleAction
            active={isMuted}
            onToggle={onToggleMute}
            label="Mute"
            activeLabel="Muted"
            icon={isMuted ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
          />
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-wa-muted">
          Favourite, pin and mute are kept in this browser session only. The WhatsApp contract has no fields or endpoints to
          persist them.
        </p>
      </div>

      {/* Conversation facts */}
      <Section title="Conversation" icon={<Info className="h-3.5 w-3.5" />}>
        <dl className="space-y-2 text-xs">
          <div className="flex items-start justify-between gap-3">
            <dt className="text-wa-muted">Assigned agent</dt>
            <dd className="text-right text-wa-text">
              {conversation.assignedTo ?? <span className="text-wa-secondary">Unassigned</span>}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="text-wa-muted">Unread</dt>
            <dd className="text-right text-wa-text">
              {conversation.unread} message{conversation.unread === 1 ? "" : "s"}
              <span className="block text-[10px] text-wa-muted">Read-only — no mark-as-read endpoint</span>
            </dd>
          </div>
          <div className="flex items-start justify-between gap-3">
            <dt className="text-wa-muted">Last activity</dt>
            <dd className="text-right font-mono text-[11px] text-wa-text">{formatLongDateTime(conversation.lastMessageAt)}</dd>
          </div>
        </dl>
        <button
          type="button"
          disabled
          title="Not connected — the WhatsApp contract has no assignment endpoint."
          className="mt-3 inline-flex h-8 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-lg border border-dashed border-wa-border bg-wa-chat/40 px-3 text-[11px] font-semibold text-wa-muted"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Assign or reassign agent — not connected
        </button>
        <p className="mt-1.5 text-[10px] leading-relaxed text-wa-muted">
          Assignment is read-only. The backend contract exposes no endpoint for changing it, so the control is disabled rather than
          faked.
        </p>
      </Section>

      {/* Linked inquiries */}
      <Section
        title="Linked inquiries"
        icon={<Link2 className="h-3.5 w-3.5" />}
        action={<span className="font-mono text-[10px] text-wa-muted">{linkedInquiries.length}</span>}
      >
        {linkedInquiries.length === 0 ? (
          <p className="text-xs leading-relaxed text-wa-secondary">
            No inquiry in the current data source uses this phone number.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {linkedInquiries.map((inquiry) => (
              <li key={inquiry.id}>
                <Link
                  href={`/inquiries/${inquiry.id}`}
                  className="group flex items-start justify-between gap-2 rounded-lg border border-wa-border bg-wa-chat/50 px-2.5 py-2 transition-colors hover:border-wa-accent/50 hover:bg-wa-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-wa-text">{inquiry.subject}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-wa-muted">
                      <span className="font-mono">{inquiry.ref}</span>
                      <span>·</span>
                      <span>{titleCase(inquiry.source)}</span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <Badge tone={INQUIRY_STATUS_TONE[inquiry.status]}>{titleCase(inquiry.status)}</Badge>
                    <ExternalLink className="h-3 w-3 text-wa-muted transition-colors group-hover:text-wa-accent-strong" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[10px] leading-relaxed text-wa-muted">
          Matched on phone number{preview ? " in preview inquiry data" : ""}. Only existing inquiry records are shown.
        </p>
      </Section>

      {/* Projects & tasks */}
      <Section title="Projects & tasks" icon={<FolderKanban className="h-3.5 w-3.5" />}>
        <div className="rounded-lg border border-dashed border-wa-border bg-wa-chat/40 px-3 py-2.5">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-wa-secondary">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wa-muted" aria-hidden="true" />
            <span>
              Not connected. Projects and tasks have no contact or conversation field in the backend contract, so no relationship
              can be shown without inventing one.
            </span>
          </p>
        </div>
      </Section>

      {/* Notes */}
      <Section title="Notes" icon={<StickyNote className="h-3.5 w-3.5" />}>
        <label htmlFor="wa-note-draft" className="mb-1.5 block text-[10px] leading-relaxed text-wa-muted">
          Scratch note — kept in this browser session only, not saved to the backend. No WhatsApp notes endpoint exists.
        </label>
        <div className="flex items-start gap-1.5">
          <textarea
            id="wa-note-draft"
            rows={2}
            value={noteDraft}
            maxLength={500}
            onChange={(e) => setNoteDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                submitNote();
              }
            }}
            placeholder="Add a session-only note"
            className="scroll-thin min-h-[52px] flex-1 resize-none rounded-lg border border-wa-border bg-wa-chat px-2.5 py-2 text-xs leading-relaxed text-wa-text placeholder:text-wa-muted focus:border-wa-accent focus:outline-none focus:ring-2 focus:ring-wa-accent/35"
          />
          <button
            type="button"
            onClick={submitNote}
            disabled={!noteDraft.trim()}
            className="inline-flex h-8 shrink-0 items-center rounded-lg border border-wa-border bg-wa-elevated px-2.5 text-[11px] font-semibold text-wa-text transition-colors hover:border-wa-accent/50 hover:text-wa-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add
          </button>
        </div>
        <p className="mt-1 text-[10px] text-wa-muted">Ctrl/⌘ + Enter adds the note. Notes disappear on reload.</p>

        {notes.length === 0 ? (
          <p className="mt-2.5 text-xs text-wa-secondary">No session notes yet.</p>
        ) : (
          <ul className="mt-2.5 space-y-1.5">
            {notes.map((note) => (
              <li key={note.id} className="rounded-lg border border-wa-border bg-wa-chat/50 px-2.5 py-2">
                <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-wa-text">{note.body}</p>
                <p className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px] text-wa-muted">
                  <span>{formatLongDateTime(note.at)}</span>
                  <span>Session only</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Activity derived from messages */}
      <Section title="Activity" icon={<UserCheck className="h-3.5 w-3.5" />}>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          {[
            { label: "Messages", value: stats.total },
            { label: "Outbound", value: stats.outbound },
            { label: "Inbound", value: stats.inbound },
            { label: "Failed sends", value: stats.failed },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-wa-border bg-wa-chat/50 px-2.5 py-2">
              <dt className="text-[10px] uppercase tracking-wide text-wa-muted">{item.label}</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-wa-text">{item.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[10px] leading-relaxed text-wa-muted">
          {stats.last
            ? `Latest message recorded ${formatLongDateTime(stats.last.timestamp)}. Totals are derived from the message records for this conversation.`
            : "No message records exist for this conversation yet."}
        </p>
      </Section>

      {/* Provenance + sending contract */}
      <div className="border-t border-wa-border px-4 py-3.5">
        {preview ? (
          <p className="mb-2.5 flex items-start gap-2 rounded-lg border border-wa-accent/25 bg-wa-accent/10 px-2.5 py-2 text-[10px] leading-relaxed text-wa-secondary">
            <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wa-accent" aria-hidden="true" />
            <span title={previewReason}>
              <span className="font-semibold text-wa-accent-strong">Preview data</span> — sample contact, messages and delivery
              states, not real customer records.
            </span>
          </p>
        ) : null}
        <p className="text-[10px] leading-relaxed text-wa-muted">
          Outbound messages are sent only through the authenticated server action to{" "}
          <span className="font-mono text-wa-secondary">POST {messagesEndpoint}</span>. Recipient, content and confirmation are
          validated again on the server, and every attempt is recorded in the audit trail. Meta tokens never reach the browser.
        </p>
      </div>
    </div>
  );
}
