"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { AlertTriangle, CheckCheck, FileText, MessageCircle, Search, Send } from "lucide-react";
import type { WaConversation, WaMessage, WaTemplate } from "@/lib/domain/types";
import type { FormState } from "@/lib/actions/types";
import { sendWhatsAppMessage } from "@/lib/actions/whatsapp";
import { WA_MESSAGE_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState, PermissionDenied } from "@/components/ui/states";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { cn, formatDateTime, formatTime, titleCase } from "@/lib/utils";

const CONVERSATION_TONE = { open: "brand", pending: "warn", resolved: "neutral" } as const;
const TEMPLATE_TONE = { approved: "brand", pending: "warn", rejected: "danger", paused: "neutral" } as const;

function renderTemplate(body: string, values: string[]): string {
  return body.replace(/\{\{(\d+)\}\}/g, (match, index: string) => {
    const value = values[Number(index) - 1];
    return value && value.trim() ? value : match;
  });
}

function normalisePhone(value: string): string {
  return value.replace(/[\s\-().]/g, "");
}

export function WhatsAppWorkspace({
  conversations,
  messages,
  templates,
  canSend,
  permissionMessage,
}: {
  conversations: WaConversation[];
  messages: WaMessage[];
  templates: WaTemplate[];
  canSend: boolean;
  permissionMessage: string;
}) {
  const [tab, setTab] = useState<"conversations" | "templates" | "log">("conversations");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(conversations[0]?.id ?? null);

  const filteredConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (q && !`${c.contactName} ${c.phone} ${c.lastMessagePreview} ${c.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [conversations, query, statusFilter]);

  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  const thread = useMemo(
    () => messages.filter((m) => m.conversationId === selectedId).sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [messages, selectedId],
  );

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="WhatsApp views" className="scroll-thin inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
        {[
          { id: "conversations", label: "Conversations", icon: MessageCircle, count: conversations.length },
          { id: "templates", label: "Templates", icon: FileText, count: templates.length },
          { id: "log", label: "Message log", icon: CheckCheck, count: messages.length },
        ].map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id as typeof tab)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
              tab === id ? "bg-brand/20 text-lavender ring-1 ring-inset ring-brand/30" : "text-muted hover:bg-elevated hover:text-ink",
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
            <span className={cn("rounded px-1 font-mono text-[10px]", tab === id ? "bg-brand/25 text-lavender" : "bg-elevated text-muted")}>{count}</span>
          </button>
        ))}
      </div>

      {tab === "conversations" ? (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <section aria-label="Conversations" className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
            <div className="space-y-2.5 border-b border-line p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" aria-hidden="true" />
                <Input
                  aria-label="Search conversations"
                  placeholder="Search name, phone or message…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Select aria-label="Filter conversations by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
              </Select>
            </div>
            {filteredConversations.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted">No conversations match.</p>
            ) : (
              <ul className="scroll-thin max-h-[560px] divide-y divide-line overflow-y-auto">
                {filteredConversations.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      aria-current={c.id === selectedId ? "true" : undefined}
                      className={cn(
                        "w-full px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lavender",
                        c.id === selectedId ? "bg-brand/15 shadow-[inset_3px_0_0_var(--color-brand)]" : "hover:bg-elevated/50",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink">{c.contactName}</span>
                        {c.unread > 0 ? (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 font-mono text-[10px] font-semibold text-on-brand">
                            {c.unread}
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-faint">{formatTime(c.lastMessageAt)}</span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-faint">{c.phone}</p>
                      <p className="mt-1 line-clamp-1 text-xs text-muted">{c.lastMessagePreview}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={CONVERSATION_TONE[c.status]}>{titleCase(c.status)}</Badge>
                        {c.tags.slice(0, 2).map((t) => (
                          <Badge key={t} tone="outline">{t}</Badge>
                        ))}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Conversation thread" className="flex min-h-[520px] flex-col overflow-hidden rounded-xl border border-line bg-surface card-shadow">
            {selected ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-5 py-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">{selected.contactName}</h2>
                    <p className="font-mono text-xs text-muted">{selected.phone}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={CONVERSATION_TONE[selected.status]}>{titleCase(selected.status)}</Badge>
                    <Badge tone="outline">{selected.assignedTo ? `Assigned: ${selected.assignedTo}` : "Unassigned"}</Badge>
                  </div>
                </div>

                <div className="scroll-thin flex-1 space-y-3 overflow-y-auto bg-canvas/45 px-5 py-4">
                  {thread.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted">No messages recorded for this conversation.</p>
                  ) : (
                    thread.map((m) => (
                      <div key={m.id} className={cn("flex", m.direction === "outbound" ? "justify-end" : "justify-start")}>
                        <div
                          className={cn(
                            "max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed shadow-card",
                            m.direction === "outbound"
                              ? "bg-gradient-to-br from-brand to-brand-hover text-on-brand"
                              : "border border-line bg-surface-2 text-ink",
                          )}
                        >
                          {m.templateName ? (
                            <p className={cn("mb-1 font-mono text-[10px]", m.direction === "outbound" ? "text-on-brand/80" : "text-faint")}>
                              template: {m.templateName}
                            </p>
                          ) : null}
                          <p>{m.body}</p>
                          <div className={cn("mt-1.5 flex items-center justify-end gap-1.5 text-[10px]", m.direction === "outbound" ? "text-on-brand/80" : "text-faint")}>
                            <span className="font-mono">{formatTime(m.timestamp)}</span>
                            <span className="inline-flex items-center gap-1">
                              {m.status === "failed" ? <AlertTriangle className="h-3 w-3" aria-hidden="true" /> : null}
                              {titleCase(m.status)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <WhatsAppComposer
                  key={selected.id}
                  conversation={selected}
                  templates={templates}
                  canSend={canSend}
                  permissionMessage={permissionMessage}
                />
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState title="Select a conversation" description="Choose a conversation from the list to review the thread and send a message." />
              </div>
            )}
          </section>
        </div>
      ) : null}

      {tab === "templates" ? (
        <section aria-label="Templates" className="grid gap-4 md:grid-cols-2">
          {templates.map((t) => (
            <article key={t.id} className="rounded-xl border border-line bg-surface p-5 card-shadow">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-mono text-sm font-semibold text-ink">{t.name}</h3>
                  <p className="mt-0.5 text-xs text-muted">
                    {titleCase(t.category)} · {t.language.toUpperCase()}
                  </p>
                </div>
                <Badge tone={TEMPLATE_TONE[t.status]}>{titleCase(t.status)}</Badge>
              </div>
              <p className="mt-3 rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-sm leading-relaxed text-ink">{t.body}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-faint">Variables:</span>
                {t.variables.length === 0 ? (
                  <span className="text-xs text-muted">None</span>
                ) : (
                  t.variables.map((v, i) => (
                    <Badge key={v} tone="outline">
                      {`{{${i + 1}}}`} {v}
                    </Badge>
                  ))
                )}
              </div>
              {t.status !== "approved" ? (
                <p className="mt-3 text-xs leading-relaxed text-warn">
                  This template is {t.status}. Only approved templates can be sent from the composer.
                </p>
              ) : null}
            </article>
          ))}
        </section>
      ) : null}

      {tab === "log" ? (
        <div className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <TableWrap>
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Time</TH>
                  <TH>Conversation</TH>
                  <TH>Direction</TH>
                  <TH>Status</TH>
                  <TH>Template</TH>
                  <TH>Message</TH>
                </TR>
              </THead>
              <TBody>
                {[...messages]
                  .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
                  .map((m) => {
                    const conv = conversations.find((c) => c.id === m.conversationId);
                    return (
                      <TR key={m.id}>
                        <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(m.timestamp)}</TD>
                        <TD className="text-ink">{conv?.contactName ?? m.conversationId}</TD>
                        <TD className="text-muted">{titleCase(m.direction)}</TD>
                        <TD>
                          <Badge tone={WA_MESSAGE_TONE[m.status]}>{titleCase(m.status)}</Badge>
                        </TD>
                        <TD className="font-mono text-xs text-muted">{m.templateName ?? "—"}</TD>
                        <TD className="max-w-72 truncate text-xs text-muted">{m.body}</TD>
                      </TR>
                    );
                  })}
              </TBody>
            </Table>
          </TableWrap>
        </div>
      ) : null}
    </div>
  );
}

function WhatsAppComposer({
  conversation,
  templates,
  canSend,
  permissionMessage,
}: {
  conversation: WaConversation;
  templates: WaTemplate[];
  canSend: boolean;
  permissionMessage: string;
}) {
  const [state, setState] = useState<FormState>(null);
  const [pending, startTransition] = useTransition();
  const approvedTemplates = useMemo(() => templates.filter((t) => t.status === "approved"), [templates]);
  const [mode, setMode] = useState<"template" | "reply">(approvedTemplates.length > 0 ? "template" : "reply");
  const [recipient, setRecipient] = useState(conversation.phone);
  const [templateName, setTemplateName] = useState(approvedTemplates[0]?.name ?? "");
  const [vars, setVars] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const template = approvedTemplates.find((t) => t.name === templateName);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      setClientError(
        !phoneOk
          ? "Enter a valid recipient number in international format."
          : !varsOk
            ? "Fill in every template variable."
            : !messageOk
              ? "Enter a reply message."
              : "Tick the confirmation box before sending.",
      );
      return;
    }
    setClientError(null);
    const fd = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await sendWhatsAppMessage(null, fd);
      setState(result);
      if (result?.ok) {
        setMessage("");
        setVars((prev) => prev.map(() => ""));
        setConfirmed(false);
      }
    });
  };

  const phoneOk = /^\+?[1-9]\d{7,14}$/.test(normalisePhone(recipient));
  const varsOk = mode === "template" ? Boolean(template) && vars.every((v) => v.trim().length > 0) : true;
  const messageOk = mode === "reply" ? message.trim().length > 0 : true;
  const canSubmit = canSend && phoneOk && varsOk && messageOk && confirmed && !pending;

  const rendered = mode === "template" && template ? renderTemplate(template.body, vars) : message.trim();

  return (
    <div className="border-t border-line bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">Send message</h3>
        <div className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5" role="group" aria-label="Message type">
          <button
            type="button"
            onClick={() => {
              setMode("template");
              setConfirmed(false);
              setClientError(null);
            }}
            aria-pressed={mode === "template"}
            className={cn("rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender", mode === "template" ? "bg-elevated text-lavender ring-1 ring-inset ring-brand/30" : "text-muted hover:text-ink")}
          >
            Template
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("reply");
              setConfirmed(false);
              setClientError(null);
            }}
            aria-pressed={mode === "reply"}
            className={cn("rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender", mode === "reply" ? "bg-elevated text-lavender ring-1 ring-inset ring-brand/30" : "text-muted hover:text-ink")}
          >
            Free-form reply
          </button>
        </div>
      </div>

      {!canSend ? <PermissionDenied title="Sending is locked" description={permissionMessage} className="mb-3" /> : null}

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <input type="hidden" name="conversationId" value={conversation.id} />
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="templateName" value={mode === "template" ? templateName : ""} />
        <input type="hidden" name="variables" value={JSON.stringify(vars)} />
        <input type="hidden" name="confirmed" value={confirmed ? "true" : "false"} />

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Recipient (E.164)" htmlFor="wa-recipient" required hint="Only send to contacts who have consented to receive messages.">
            <Input
              id="wa-recipient"
              name="recipient"
              value={recipient}
              onChange={(e) => {
                setRecipient(e.target.value);
                setConfirmed(false);
              }}
              placeholder="+919820041122"
              inputMode="tel"
              autoComplete="off"
              aria-invalid={!phoneOk}
            />
          </Field>
          {mode === "template" ? (
            <Field label="Approved template" htmlFor="wa-template" required>
              <Select
                id="wa-template"
                value={templateName}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setTemplateName(nextName);
                  const nextTemplate = approvedTemplates.find((t) => t.name === nextName);
                  setVars(nextTemplate ? nextTemplate.variables.map(() => "") : []);
                  setConfirmed(false);
                }}
              >
                {approvedTemplates.length === 0 ? <option value="">No approved templates</option> : null}
                {approvedTemplates.map((t) => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </Select>
            </Field>
          ) : null}
        </div>

        {mode === "template" && template ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {template.variables.map((label, i) => (
              <Field key={`${template.id}-${i}`} label={`Variable {{${i + 1}}} — ${label}`} htmlFor={`wa-var-${i}`} required>
                <Input
                  id={`wa-var-${i}`}
                  value={vars[i] ?? ""}
                  maxLength={300}
                  onChange={(e) => {
                    const next = [...vars];
                    next[i] = e.target.value;
                    setVars(next);
                    setConfirmed(false);
                  }}
                />
              </Field>
            ))}
          </div>
        ) : null}

        {mode === "reply" ? (
          <Field
            label="Reply message"
            htmlFor="wa-message"
            required
            hint="Free-form messages are only delivered inside an open 24-hour customer service window. Use a template outside that window. Max 1024 characters."
          >
            <Textarea
              id="wa-message"
              name="message"
              value={message}
              maxLength={1024}
              onChange={(e) => {
                setMessage(e.target.value);
                setConfirmed(false);
              }}
              placeholder="Type the reply to send…"
            />
          </Field>
        ) : (
          <input type="hidden" name="message" value="" />
        )}

        <div className="rounded-lg border border-line bg-surface-2 px-3.5 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Preview</p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">{rendered || "—"}</p>
          <p className="mt-2 text-[11px] text-faint">
            To <span className="font-mono">{recipient || "—"}</span>
            {mode === "template" && template ? ` · template ${template.name}` : " · free-form reply"}
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            disabled={!canSend}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-brand)]"
          />
          <span>
            I confirm this message should be sent to <span className="font-mono text-ink">{recipient || "—"}</span>. The send is
            audited and cannot be recalled.
          </span>
        </label>

        {clientError ? (
          <p role="alert" className="text-xs font-medium text-danger">{clientError}</p>
        ) : null}

        <ActionFeedback result={state} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] leading-relaxed text-faint">
            Sent server-side via the backend adapter. Meta tokens never reach the browser.
          </p>
          <Button type="submit" variant="primary" disabled={!canSubmit}>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {pending ? "Sending…" : "Send message"}
          </Button>
        </div>
      </form>
    </div>
  );
}
