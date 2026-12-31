"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Lock,
  MessageCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
} from "@/components/ui/primitives";
import { FilterBar, SearchInput, SelectFilter } from "@/components/ui/data";
import { Modal } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { useSessionAttempts } from "@/components/shell/session-context";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { WaTemplate, WaThread } from "@/lib/data/types";
import { messageStatusTone, resultTone, templateStatusTone, threadStatusTone } from "@/lib/ui/tones";
import { cn, formatDateTime, titleCase, truncate } from "@/lib/utils";

const MAX_MESSAGE_LENGTH = 1024;

interface SendResult {
  ok: boolean;
  status: number;
  message: string;
  auditId: string | null;
}

export function WhatsAppView({
  principal,
  threads,
  templates,
}: {
  principal: Principal | null;
  threads: WaThread[];
  templates: WaTemplate[];
}) {
  const { attempts, addAttempt } = useSessionAttempts();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(threads[0]?.id ?? null);
  const [threadQuery, setThreadQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<SendResult | null>(null);

  const selectedThread = useMemo(
    () => threads.find((thread) => thread.id === selectedThreadId) ?? null,
    [threads, selectedThreadId],
  );

  const filteredThreads = useMemo(() => {
    const needle = threadQuery.trim().toLowerCase();
    return threads.filter((thread) => {
      if (statusFilter !== "all" && thread.status !== statusFilter) return false;
      if (needle && !`${thread.contactLabel} ${thread.contactRef} ${thread.tags.join(" ")}`.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [threads, threadQuery, statusFilter]);

  const selectThread = (threadId: string) => {
    setSelectedThreadId(threadId);
    setMessage("");
    setConfirmed(false);
    setSendResult(null);
  };

  const guard = guardAction(principal, "whatsapp.send", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : threads.length === 0 ? "empty" : "ready";
  const threadClosed = selectedThread?.status === "closed";
  const trimmedMessage = message.trim();
  const canReview = Boolean(selectedThread) && !threadClosed && trimmedMessage.length > 0 && trimmedMessage.length <= MAX_MESSAGE_LENGTH;
  const unreadTotal = threads.reduce((sum, thread) => sum + thread.unread, 0);

  const openConfirm = () => {
    setSendResult(null);
    setConfirmed(false);
    setConfirmOpen(true);
  };

  const closeConfirm = () => {
    if (sending) return;
    setConfirmOpen(false);
  };

  async function attemptSend() {
    if (!selectedThread || !confirmed || !trimmedMessage || sending) return;
    setSending(true);
    setSendResult(null);
    const payload = {
      threadId: selectedThread.id,
      recipientRef: selectedThread.contactRef,
      recipientLabel: selectedThread.contactLabel,
      message: trimmedMessage,
      confirmed: true as const,
    };
    try {
      const response = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      interface SendApiResponse {
        ok?: boolean;
        error?: { code?: string; message?: string };
        audit?: { id?: string };
      }
      let data: SendApiResponse | null = null;
      try {
        data = (await response.json()) as SendApiResponse;
      } catch {
        data = null;
      }
      const auditId = data?.audit?.id ?? null;
      const reason =
        data?.error?.message ??
        (response.ok ? "The server accepted the request." : `The send request failed with HTTP ${response.status}.`);
      const outcome: "sent" | "denied" | "failed" = response.ok
        ? "sent"
        : response.status === 401 || response.status === 403
          ? "denied"
          : "failed";
      const result: SendResult = { ok: Boolean(response.ok), status: response.status, message: reason, auditId };
      setSendResult(result);
      setConfirmed(false);
      addAttempt({
        id: `attempt-${Date.now()}`,
        at: new Date().toISOString(),
        threadId: selectedThread.id,
        contactLabel: selectedThread.contactLabel,
        messagePreview: truncate(trimmedMessage, 120),
        outcome,
        reason,
        auditId,
      });
    } catch {
      const reason = "Network error: the send request could not reach the server. Nothing was sent.";
      setSendResult({ ok: false, status: 0, message: reason, auditId: null });
      setConfirmed(false);
      addAttempt({
        id: `attempt-${Date.now()}`,
        at: new Date().toISOString(),
        threadId: selectedThread.id,
        contactLabel: selectedThread.contactLabel,
        messagePreview: truncate(trimmedMessage, 120),
        outcome: "failed",
        reason,
        auditId: null,
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / WhatsApp"
        title="WhatsApp inbox"
        description="Conversation threads, message history and templates. Sending is human-confirmed, permission-checked server-side, audited, and never automatic."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">
              {threads.length} sample threads · {unreadTotal} unread
            </span>
          </>
        }
      />

      <Callout tone="warning" title="Sending is guarded end to end" icon={<Lock aria-hidden="true" className="h-4 w-4" />}>
        Every send requires a permission check, a preview of the recipient and exact message, and explicit confirmation.
        Attempts are posted to the server-side guarded route which fails closed when no session or provider is
        connected, and every attempt is audit-logged. Nothing is ever sent automatically.
      </Callout>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to the WhatsApp inbox."
        emptyTitle="No conversations"
        emptyDescription="Conversation threads appear here once a messaging provider is connected."
      >
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          {/* Inbox */}
          <Card className="overflow-hidden">
            <div className="grid md:grid-cols-[280px_minmax(0,1fr)]">
              {/* Thread list */}
              <div className="flex min-h-[420px] flex-col border-b border-border md:border-b-0 md:border-r">
                <div className="border-b border-border">
                  <div className="flex items-center justify-between px-4 pt-4">
                    <h2 className="text-sm font-semibold text-foreground">Conversations</h2>
                    <Badge tone="neutral">{filteredThreads.length}</Badge>
                  </div>
                  <div className="mt-3">
                    <FilterBar>
                      <SearchInput
                        value={threadQuery}
                        onChange={setThreadQuery}
                        label="Search conversations"
                        placeholder="Search contact or tag"
                        className="sm:max-w-none"
                      />
                      <SelectFilter
                        label="Filter by thread status"
                        allLabel="All statuses"
                        value={statusFilter}
                        onChange={setStatusFilter}
                        options={[
                          { value: "open", label: "Open" },
                          { value: "pending", label: "Pending" },
                          { value: "closed", label: "Closed" },
                        ]}
                      />
                    </FilterBar>
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto scroll-thin md:max-h-[560px]">
                  {filteredThreads.length === 0 ? (
                    <div className="p-4">
                      <EmptyState
                        title="No conversations match"
                        description="Try another contact search or status filter."
                        icon={<MessageCircle aria-hidden="true" className="h-5 w-5" />}
                      />
                    </div>
                  ) : (
                    <ul className="divide-y divide-border/70">
                      {filteredThreads.map((thread) => {
                        const lastMessage = thread.messages[thread.messages.length - 1];
                        const active = thread.id === selectedThreadId;
                        return (
                          <li key={thread.id}>
                            <button
                              type="button"
                              onClick={() => selectThread(thread.id)}
                              aria-pressed={active}
                              className={cn(
                                "relative w-full px-4 py-3 text-left transition-colors",
                                active ? "bg-surface-3" : "hover:bg-surface-2/70",
                              )}
                            >
                              {active ? (
                                <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-primary" />
                              ) : null}
                              <span className="flex items-start justify-between gap-2">
                                <span className="truncate text-sm font-medium text-foreground">{thread.contactLabel}</span>
                                <span className="shrink-0 font-mono text-[10px] text-faint">
                                  {formatDateTime(thread.lastAt).split(",")[1]?.trim()}
                                </span>
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-muted">
                                {lastMessage ? lastMessage.body : "No messages"}
                              </span>
                              <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <Badge tone={threadStatusTone(thread.status)}>{titleCase(thread.status)}</Badge>
                                {thread.unread > 0 ? (
                                  <Badge tone="primary">
                                    {thread.unread} unread
                                  </Badge>
                                ) : null}
                                <span className="font-mono text-[10px] text-faint">{thread.id}</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* Conversation */}
              <div className="flex min-h-[420px] flex-col">
                {selectedThread ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-foreground">{selectedThread.contactLabel}</h3>
                          <Badge tone={threadStatusTone(selectedThread.status)} dot>
                            {titleCase(selectedThread.status)}
                          </Badge>
                          <Badge tone="warning">Preview contact</Badge>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-faint">
                          {selectedThread.contactRef} · {selectedThread.id}
                          {selectedThread.assigneeName ? ` · assigned to ${selectedThread.assigneeName}` : " · unassigned"}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedThread.tags.map((tag) => (
                          <Badge key={tag} tone="neutral">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <ol
                      aria-label={`Message history with ${selectedThread.contactLabel}`}
                      className="flex-1 space-y-3 overflow-y-auto scroll-thin bg-background/40 px-4 py-4 md:max-h-[360px]"
                    >
                      {selectedThread.messages.map((item) => {
                        const outbound = item.direction === "outbound";
                        const isDraft = item.status === "draft";
                        return (
                          <li key={item.id} className={cn("flex", outbound ? "justify-end" : "justify-start")}>
                            <div
                              className={cn(
                                "max-w-[85%] rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed",
                                outbound
                                  ? "border-primary/25 bg-primary/10 text-foreground"
                                  : "border-border-strong bg-surface-2 text-foreground",
                                isDraft && "border-dashed border-warning/50 bg-warning/5",
                              )}
                            >
                              <span className="sr-only">{outbound ? "Outbound message: " : "Inbound message: "}</span>
                              <p className="whitespace-pre-wrap break-words">{item.body}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[10px] text-faint">{formatDateTime(item.at)}</span>
                                <Badge tone={messageStatusTone(item.status)}>
                                  {item.status === "draft" ? "Draft — not sent" : titleCase(item.status)}
                                </Badge>
                                {item.templateName ? <Badge tone="neutral">{item.templateName}</Badge> : null}
                                {item.actorName ? <span className="text-[10px] text-faint">{item.actorName}</span> : null}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>

                    {/* Composer */}
                    <div className="border-t border-border px-4 py-4">
                      {threadClosed ? (
                        <Callout tone="neutral" title="Thread closed">
                          This conversation is closed in the preview data. Choose an open thread to compose a reply.
                        </Callout>
                      ) : (
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            if (canReview) openConfirm();
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label htmlFor="wa-composer" className="text-xs font-medium text-foreground">
                              Message to {selectedThread.contactLabel}
                            </label>
                            <span
                              className={cn(
                                "font-mono text-[11px]",
                                trimmedMessage.length > MAX_MESSAGE_LENGTH ? "text-danger" : "text-faint",
                              )}
                            >
                              {trimmedMessage.length}/{MAX_MESSAGE_LENGTH}
                            </span>
                          </div>
                          <textarea
                            id="wa-composer"
                            value={message}
                            onChange={(event) => setMessage(event.target.value.slice(0, MAX_MESSAGE_LENGTH))}
                            rows={3}
                            placeholder="Write the exact message you want to review before sending…"
                            className="mt-1.5 w-full resize-y rounded-lg border border-border-strong bg-surface-2 px-3 py-2 text-sm leading-relaxed text-foreground placeholder:text-faint focus-visible:border-primary"
                            aria-describedby="wa-composer-hint"
                          />
                          <p id="wa-composer-hint" className="mt-1.5 text-[11px] leading-relaxed text-muted">
                            Nothing sends from this box. You will review the recipient and exact message and confirm
                            explicitly in the next step.
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <Button
                              type="submit"
                              variant="primary"
                              size="sm"
                              disabled={!canReview}
                              icon={<Send aria-hidden="true" className="h-3.5 w-3.5" />}
                            >
                              Review &amp; send
                            </Button>
                            {!canReview ? (
                              <span className="text-[11px] text-faint">Enter a message to review the send.</span>
                            ) : (
                              <span className="text-[11px] text-faint">Next step shows the exact recipient and message.</span>
                            )}
                          </div>
                        </form>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center p-6">
                    <EmptyState
                      title="Select a conversation"
                      description="Pick a thread from the list to view its message history."
                      icon={<MessageCircle aria-hidden="true" className="h-5 w-5" />}
                    />
                  </div>
                )}
              </div>
            </div>
            <PreviewFootnote />
          </Card>

          {/* Side column */}
          <div className="space-y-4">
            <Card>
              <CardHeader
                title="Templates"
                description="Provider template status is preview data. Inserting a template only fills the draft box."
              />
              <ul className="mt-3 divide-y divide-border/70">
                {templates.map((template) => (
                  <li key={template.id} className="px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-mono text-xs text-foreground">
                        <FileText aria-hidden="true" className="h-3.5 w-3.5 text-faint" />
                        {template.name}
                      </span>
                      <Badge tone={templateStatusTone(template.status)} dot>
                        {titleCase(template.status)}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{template.bodyPreview}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-faint">
                        {titleCase(template.category)} · {template.language} · updated {formatDateTime(template.updatedAt)}
                      </span>
                    </div>
                    <div className="mt-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!selectedThread || threadClosed}
                        onClick={() => setMessage(template.bodyPreview.slice(0, MAX_MESSAGE_LENGTH))}
                      >
                        Use text in draft
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <PreviewFootnote>Preview data — sample templates, not provider-verified.</PreviewFootnote>
            </Card>

            <Card>
              <CardHeader
                title="Send attempts · this session"
                description="Every attempted send is listed here with its audit reference. Session-only: not persisted."
                action={<Badge tone="neutral">{attempts.length}</Badge>}
              />
              {attempts.length === 0 ? (
                <div className="p-4 sm:p-5">
                  <EmptyState
                    title="No send attempts yet"
                    description="Attempts from this browser session will appear here, along with the audit reference returned by the server."
                    icon={<ShieldCheck aria-hidden="true" className="h-5 w-5" />}
                  />
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-border/70">
                  {attempts.map((attempt) => (
                    <li key={attempt.id} className="px-4 py-3 sm:px-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-foreground">{attempt.contactLabel}</span>
                        <Badge tone={resultTone(attempt.outcome === "sent" ? "success" : "denied")}>
                          {attempt.outcome === "sent" ? "Sent" : attempt.outcome === "denied" ? "Denied" : "Failed"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted">{attempt.reason}</p>
                      <p className="mt-1 line-clamp-2 text-[11px] italic text-faint">&ldquo;{attempt.messagePreview}&rdquo;</p>
                      <p className="mt-1 font-mono text-[10px] text-faint">
                        {formatDateTime(attempt.at)}
                        {attempt.auditId ? ` · ${attempt.auditId}` : " · no audit id"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <PreviewFootnote>Preview only — attempts are kept in memory for this session and reset on reload.</PreviewFootnote>
            </Card>
          </div>
        </div>
      </StateView>

      {/* Confirmation dialog with exact recipient + message preview */}
      <Modal
        open={confirmOpen && Boolean(selectedThread)}
        onClose={closeConfirm}
        title="Confirm WhatsApp send"
        description="Review the recipient and the exact message. Nothing has been sent yet."
        size="md"
        footer={
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-start justify-end gap-2">
              <Button variant="ghost" onClick={closeConfirm} disabled={sending}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={attemptSend}
                disabled={!confirmed || sending || !trimmedMessage}
                icon={<Send aria-hidden="true" className="h-4 w-4" />}
              >
                {sending ? "Checking permission…" : "Confirm & send"}
              </Button>
            </div>
            {!confirmed ? (
              <p className="text-right text-[11px] text-faint">Tick the confirmation box to enable sending.</p>
            ) : guard.reason ? (
              <p className="text-right text-[11px] text-warning">
                Server-side permission check expected to reject: {guard.reason.toLowerCase()}.
              </p>
            ) : null}
          </div>
        }
      >
        {selectedThread ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-border-strong bg-surface-2 p-3.5">
              <p className="eyebrow">Recipient</p>
              <p className="mt-1 text-sm font-medium text-foreground">{selectedThread.contactLabel}</p>
              <p className="mt-0.5 font-mono text-[11px] text-muted">
                {selectedThread.contactRef} · thread {selectedThread.id}
              </p>
              <p className="mt-1 text-[11px] text-faint">
                Preview contact label only — real phone numbers are never shown in this console.
              </p>
            </div>

            <div className="rounded-lg border border-border-strong bg-surface-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="eyebrow">Exact message</p>
                <span className="font-mono text-[11px] text-faint">{trimmedMessage.length} characters</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                {trimmedMessage}
              </p>
            </div>

            <Callout
              tone={guard.allowed ? "success" : "warning"}
              title={guard.allowed ? "Permission check passed" : "Permission check: this send will be rejected"}
              icon={
                guard.allowed ? (
                  <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <ShieldAlert aria-hidden="true" className="h-4 w-4" />
                )
              }
            >
              {guard.detail} The server re-checks permissions and logs every attempt; this console never sends automatically.
            </Callout>

            <label className="flex items-start gap-2.5 rounded-lg border border-border-strong bg-surface-2 p-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>
                I confirm I want to send this exact message to <span className="font-medium">{selectedThread.contactLabel}</span>.
              </span>
            </label>

            {sendResult ? (
              <Callout
                tone={sendResult.ok ? "success" : "danger"}
                title={sendResult.ok ? "Message accepted by the server" : "Not sent"}
                icon={
                  sendResult.ok ? (
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <TriangleAlert aria-hidden="true" className="h-4 w-4" />
                  )
                }
              >
                <p>{sendResult.message}</p>
                <p className="mt-1">
                  {sendResult.status > 0 ? `HTTP ${sendResult.status} · ` : ""}
                  Audit reference:{" "}
                  <span className="font-mono text-foreground">{sendResult.auditId ?? "not returned (server log only)"}</span>
                </p>
                <p className="mt-1 text-[11px] text-faint">
                  The attempt is listed under &ldquo;Send attempts · this session&rdquo;. Durable audit persistence is not
                  connected yet, so the entry is not saved across reloads.
                </p>
              </Callout>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
