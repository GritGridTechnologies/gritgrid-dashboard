"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { Lock, Paperclip, Send, Smile, X } from "lucide-react";
import type { WaConversation, WaTemplate } from "@/lib/domain/types";
import type { FormState } from "@/lib/actions/types";
import { sendWhatsAppMessage } from "@/lib/actions/whatsapp";
import { Button } from "@/components/ui/button";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { Field, Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { WaIconButton } from "./wa-ui";
import { hasUnresolvedVariables, isE164, normalisePhone, renderTemplate } from "./wa-utils";

const EMOJIS = [
  "😀", "😊", "😂", "🙏", "👍", "👋", "✅", "📅",
  "📄", "💼", "🚚", "📦", "💰", "📍", "⏰", "🎉",
  "❤️", "🤝", "📞", "✉️", "🔔", "⚠️", "🙌", "😅",
];

const MAX_REPLY_LENGTH = 1024;
const MAX_VARIABLE_LENGTH = 300;

export function ChatComposer({
  conversation,
  templates,
  canSend,
  permissionMessage,
  preview,
  onAccepted,
}: {
  conversation: WaConversation;
  templates: WaTemplate[];
  canSend: boolean;
  permissionMessage: string;
  preview: boolean;
  onAccepted: () => void;
}) {
  const approvedTemplates = useMemo(() => templates.filter((t) => t.status === "approved"), [templates]);
  const initialTemplate = approvedTemplates[0];

  const [mode, setMode] = useState<"reply" | "template">("reply");
  const [message, setMessage] = useState("");
  const [templateName, setTemplateName] = useState(initialTemplate?.name ?? "");
  const [vars, setVars] = useState<string[]>(() => (initialTemplate ? initialTemplate.variables.map(() => "") : []));
  const [confirmed, setConfirmed] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [result, setResult] = useState<FormState>(null);
  const [pending, startTransition] = useTransition();

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiWrapRef = useRef<HTMLDivElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const pendingRef = useRef(false);

  const template = approvedTemplates.find((t) => t.name === templateName) ?? null;
  const recipientE164 = normalisePhone(conversation.phone);
  const phoneOk = isE164(conversation.phone);
  const trimmed = message.trim();
  const renderedTemplate = template ? renderTemplate(template.body, vars) : "";
  const varsOk =
    mode === "reply"
      ? true
      : template
        ? template.variables.every((_, i) => (vars[i] ?? "").trim().length > 0) && !hasUnresolvedVariables(renderedTemplate)
        : false;
  const replyOk = mode === "reply" && trimmed.length > 0 && message.length <= MAX_REPLY_LENGTH;
  const contentOk = mode === "reply" ? replyOk : Boolean(template) && varsOk && renderedTemplate.trim().length > 0;
  const exactMessage = mode === "reply" ? trimmed : renderedTemplate;

  const lockReason = !canSend
    ? permissionMessage
    : preview
      ? "Preview data is being shown because the WhatsApp backend endpoints (/api/whatsapp/conversations, /messages, /templates) are not available. Outbound sending is disabled until the backend is connected."
      : !phoneOk
        ? `This conversation's phone number (${conversation.phone || "missing"}) is not a valid E.164 number, so sending is disabled.`
        : mode === "template" && !template
          ? "No approved template is selected. Template sending is disabled."
          : null;
  const sendLocked = Boolean(lockReason);
  const canConfirm = !sendLocked && confirmed && !pending && contentOk;

  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  useEffect(() => {
    if (!message && textareaRef.current) textareaRef.current.style.height = "";
  }, [message]);

  useEffect(() => {
    if (!emojiOpen) return;
    const onDown = (event: MouseEvent) => {
      if (emojiWrapRef.current && !emojiWrapRef.current.contains(event.target as Node)) setEmojiOpen(false);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setEmojiOpen(false);
        emojiButtonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [emojiOpen]);

  useEffect(() => {
    if (!reviewOpen) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !pendingRef.current) setReviewOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus?.();
    };
  }, [reviewOpen]);

  const resetForResend = () => {
    setConfirmed(false);
    setResult(null);
    setClientError(null);
  };

  const switchMode = (next: "reply" | "template") => {
    if (next === "template" && approvedTemplates.length === 0) return;
    setMode(next);
    setEmojiOpen(false);
    resetForResend();
  };

  const chooseTemplate = (name: string) => {
    setTemplateName(name);
    const next = approvedTemplates.find((t) => t.name === name);
    setVars(next ? next.variables.map(() => "") : []);
    resetForResend();
  };

  const proceedToReview = () => {
    let error: string | null = null;
    if (!phoneOk) error = "This conversation's phone number is not a valid E.164 number.";
    else if (mode === "template" && !template) error = "Choose an approved template before continuing.";
    else if (mode === "template" && !varsOk) error = "Fill in every template variable before continuing.";
    else if (mode === "reply" && !trimmed) error = "Type a message before continuing.";
    else if (mode === "reply" && message.length > MAX_REPLY_LENGTH) error = `Messages are limited to ${MAX_REPLY_LENGTH} characters.`;

    if (error) {
      setClientError(error);
      return;
    }
    setClientError(null);
    setResult(null);
    setConfirmed(false);
    setEmojiOpen(false);
    setReviewOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    proceedToReview();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    proceedToReview();
  };

  const handleChange = (value: string, el: HTMLTextAreaElement) => {
    setMessage(value);
    setConfirmed(false);
    setResult(null);
    if (clientError) setClientError(null);
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? message.length;
    const end = el?.selectionEnd ?? message.length;
    const next = (message.slice(0, start) + emoji + message.slice(end)).slice(0, MAX_REPLY_LENGTH);
    setMessage(next);
    setConfirmed(false);
    setResult(null);
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = Math.min(start + emoji.length, next.length);
      el.setSelectionRange(pos, pos);
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    });
  };

  const confirmSend = () => {
    if (!canConfirm || !contentOk) return;
    const fd = new FormData();
    fd.set("conversationId", conversation.id);
    fd.set("recipient", recipientE164);
    fd.set("mode", mode);
    fd.set("templateName", mode === "template" && template ? template.name : "");
    fd.set("variables", JSON.stringify(mode === "template" ? vars.map((v) => v.trim()) : []));
    fd.set("message", mode === "reply" ? trimmed : "");
    fd.set("confirmed", "true");
    fd.set("consent", "true");

    startTransition(async () => {
      const res = await sendWhatsAppMessage(null, fd);
      setResult(res);
      if (res?.ok) {
        setMessage("");
        setVars((prev) => prev.map(() => ""));
        setConfirmed(false);
        onAccepted();
      }
    });
  };

  const closeReview = () => {
    if (pending) return;
    setReviewOpen(false);
  };

  const emojiDisabled = mode !== "reply";

  return (
    <div className="shrink-0 border-t border-wa-border bg-wa-panel">
      {lockReason ? (
        <div id="wa-composer-lock" className="flex items-start gap-2 border-b border-warn/25 bg-warn-soft/50 px-3 py-2 text-[11px] leading-relaxed text-warn">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-semibold">Sending locked.</span> {lockReason}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5">
        <div className="inline-flex rounded-lg border border-wa-border bg-wa-chat/70 p-0.5" role="group" aria-label="Message type">
          <button
            type="button"
            aria-pressed={mode === "reply"}
            onClick={() => switchMode("reply")}
            className={cn(
              "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
              mode === "reply" ? "bg-wa-elevated text-wa-accent-strong" : "text-wa-secondary hover:text-wa-text",
            )}
          >
            Reply
          </button>
          <button
            type="button"
            aria-pressed={mode === "template"}
            disabled={approvedTemplates.length === 0}
            title={approvedTemplates.length === 0 ? "No approved templates are available." : "Send an approved template"}
            onClick={() => switchMode("template")}
            className={cn(
              "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender disabled:cursor-not-allowed disabled:opacity-45",
              mode === "template" ? "bg-wa-elevated text-wa-accent-strong" : "text-wa-secondary hover:text-wa-text",
            )}
          >
            Template
          </button>
        </div>
        <p className="min-w-0 truncate text-[11px] text-wa-secondary">
          To{" "}
          <span className={cn("font-mono", phoneOk ? "text-wa-text" : "text-warn")}>{conversation.phone || "number missing"}</span>
          {!phoneOk ? " · invalid E.164" : ""}
        </p>
      </div>

      {mode === "template" ? (
        <div className="space-y-2.5 px-3 pt-2.5">
          <Field label="Approved template" htmlFor="wa-template-select" required>
            <Select id="wa-template-select" value={templateName} onChange={(e) => chooseTemplate(e.target.value)}>
              {approvedTemplates.length === 0 ? <option value="">No approved templates</option> : null}
              {approvedTemplates.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name} · {t.category} · {t.language.toUpperCase()}
                </option>
              ))}
            </Select>
          </Field>
          {template && template.variables.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {template.variables.map((label, i) => (
                <Field key={`${template.id}-${i}`} label={`Variable {{${i + 1}}} — ${label}`} htmlFor={`wa-var-${i}`} required>
                  <input
                    id={`wa-var-${i}`}
                    value={vars[i] ?? ""}
                    maxLength={MAX_VARIABLE_LENGTH}
                    onChange={(e) => {
                      const next = [...vars];
                      next[i] = e.target.value;
                      setVars(next);
                      resetForResend();
                    }}
                    className="h-9 w-full rounded-lg border border-wa-border bg-wa-chat px-3 text-sm text-wa-text placeholder:text-wa-muted hover:border-wa-border-strong focus:border-wa-accent focus:outline-none focus:ring-2 focus:ring-wa-accent/35"
                  />
                </Field>
              ))}
            </div>
          ) : null}
          {approvedTemplates.length === 0 ? (
            <p className="text-[11px] leading-relaxed text-wa-secondary">
              No approved templates are available. Only approved templates can be sent; pending, paused or rejected templates are excluded.
            </p>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="flex items-end gap-1.5 px-2.5 pb-1.5 pt-2" noValidate>
        <div className="relative" ref={emojiWrapRef}>
          {emojiOpen ? (
            <div
              role="dialog"
              aria-label="Emoji picker"
              className="absolute bottom-12 left-0 z-20 w-[264px] rounded-xl border border-wa-border bg-wa-panel p-2 shadow-pop"
            >
              <div className="grid grid-cols-8 gap-0.5">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Insert ${emoji}`}
                    onClick={() => insertEmoji(emoji)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-lg leading-none transition-colors hover:bg-wa-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <button
            ref={emojiButtonRef}
            type="button"
            aria-label={emojiDisabled ? "Insert emoji (available for free-form replies only)" : "Insert emoji"}
            aria-haspopup="dialog"
            aria-expanded={emojiOpen}
            disabled={emojiDisabled}
            title={
              emojiDisabled
                ? "Emoji can be inserted in free-form replies. Template text is fixed by the approved template."
                : "Insert emoji"
            }
            onClick={() => setEmojiOpen((v) => !v)}
            className={cn(
              "inline-flex h-10 w-9 items-center justify-center rounded-lg text-wa-secondary transition-colors hover:bg-wa-elevated hover:text-wa-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent",
              emojiOpen && "bg-wa-accent/15 text-wa-accent-strong",
            )}
          >
            <Smile className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <span
          className="inline-flex"
          title="Attachments are not available — the backend contract has no media upload endpoint."
        >
          <button
            type="button"
            disabled
            aria-label="Attach file (not available — the backend contract has no media upload endpoint)"
            className="inline-flex h-10 w-9 cursor-not-allowed items-center justify-center rounded-lg text-wa-secondary opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
          >
            <Paperclip className="h-5 w-5" aria-hidden="true" />
          </button>
        </span>

        {mode === "reply" ? (
          <textarea
            ref={textareaRef}
            id="wa-composer-input"
            aria-label={`Message to ${conversation.contactName}`}
            aria-describedby={lockReason ? "wa-composer-lock" : undefined}
            rows={1}
            value={message}
            maxLength={MAX_REPLY_LENGTH}
            onChange={(e) => handleChange(e.target.value, e.currentTarget)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message"
            className="scroll-thin min-h-10 max-h-32 flex-1 resize-none rounded-xl border border-wa-border bg-wa-chat px-3.5 py-2.5 text-sm leading-relaxed text-wa-text placeholder:text-wa-muted transition-colors hover:border-wa-border-strong focus:border-wa-accent focus:outline-none focus:ring-2 focus:ring-wa-accent/35"
          />
        ) : (
          <div className="min-h-10 flex-1 rounded-xl border border-wa-border bg-wa-chat/70 px-3.5 py-2.5 text-xs leading-relaxed text-wa-secondary">
            The approved template text and variables above are shown as the exact message in the review dialog.
          </div>
        )}

        <button
          type="submit"
          aria-label={sendLocked ? "Review message (sending is locked)" : "Review and send message"}
          title={sendLocked ? "Review message — sending is locked" : "Review before sending"}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-wa-accent text-wa-bg transition-colors hover:bg-wa-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-wa-panel active:translate-y-px"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      {clientError ? (
        <p role="alert" className="px-3 pb-1 text-[11px] font-medium text-danger">
          {clientError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-3 pb-2 text-[10px] leading-relaxed text-wa-muted">
        <span>
          {mode === "reply"
            ? "Enter to review · Shift+Enter for a new line · Text only"
            : template
              ? `Template ${template.name} · ${template.category} · ${template.language.toUpperCase()}`
              : "Template mode"}
        </span>
        {mode === "reply" ? (
          <span className={cn("font-mono tabular-nums", message.length > 900 && "text-warn")}>
            {message.length}/{MAX_REPLY_LENGTH}
          </span>
        ) : null}
      </div>

      {reviewOpen ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="wa-review-title">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close review dialog"
            onClick={closeReview}
            className="absolute inset-0 cursor-default bg-wa-bg/80 backdrop-blur-sm"
          />
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-wa-border bg-wa-panel shadow-pop outline-none sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-wa-border px-4 py-3">
              <div className="min-w-0">
                <h3 id="wa-review-title" className="text-sm font-semibold text-wa-text">
                  Review before sending
                </h3>
                <p className="mt-0.5 text-[11px] text-wa-secondary">Nothing is sent until you confirm.</p>
              </div>
              <WaIconButton label="Close review dialog" onClick={closeReview} disabled={pending} className="h-8 w-8">
                <X className="h-4 w-4" aria-hidden="true" />
              </WaIconButton>
            </div>

            <div className="scroll-thin flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
              <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5 text-xs">
                <dt className="text-wa-muted">Recipient</dt>
                <dd className="min-w-0 text-wa-text">
                  {conversation.contactName}{" "}
                  <span className="font-mono text-wa-secondary">{recipientE164 || "—"}</span>
                </dd>
                <dt className="text-wa-muted">Type</dt>
                <dd className="min-w-0 text-wa-text">
                  {mode === "template" && template ? (
                    <>
                      Template <span className="font-mono">{template.name}</span> · {template.category} ·{" "}
                      {template.language.toUpperCase()}
                    </>
                  ) : (
                    "Free-form reply"
                  )}
                </dd>
                {mode === "template" && template && template.variables.length > 0 ? (
                  <>
                    <dt className="text-wa-muted">Variables</dt>
                    <dd className="min-w-0">
                      <ul className="space-y-1">
                        {template.variables.map((label, i) => (
                          <li key={`${template.id}-review-${i}`} className="text-wa-text">
                            <span className="font-mono text-wa-accent-strong">{`{{${i + 1}}}`}</span>{" "}
                            <span className="text-wa-secondary">{label}:</span> {vars[i] || "—"}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </>
                ) : null}
              </dl>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-wa-muted">Exact message</p>
                <div className="rounded-2xl rounded-br-md bg-wa-outgoing px-3.5 py-2.5 text-sm leading-relaxed text-wa-text">
                  <p className="whitespace-pre-wrap break-words">{exactMessage || "—"}</p>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-wa-secondary">
                {mode === "reply"
                  ? "Free-form replies are delivered only inside an open 24-hour customer service window. If the window has closed, the backend will reject the reply — use an approved template instead."
                  : "Only approved templates can be sent. The backend applies the final template policy check before dispatch."}
              </p>

              {lockReason ? (
                <div className="flex items-start gap-2 rounded-lg border border-warn/30 bg-warn-soft/50 px-3 py-2 text-[11px] leading-relaxed text-warn">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <p>
                    <span className="font-semibold">Send disabled.</span> {lockReason}
                  </p>
                </div>
              ) : null}

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-wa-border bg-wa-chat/60 px-3 py-2.5 text-[11px] leading-relaxed text-wa-secondary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-wa-accent/50">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => {
                    setConfirmed(e.target.checked);
                    setResult(null);
                  }}
                  disabled={sendLocked || pending}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--color-wa-accent)]"
                />
                <span>
                  I confirm this recipient has consented to receive WhatsApp messages and that this message should be sent to{" "}
                  <span className="font-mono text-wa-text">{recipientE164 || "—"}</span>. The send is audited, cannot be recalled, and
                  delivery is reported only from backend evidence.
                </span>
              </label>

              {result ? <ActionFeedback result={result} /> : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-wa-border bg-wa-chat/40 px-4 py-3">
              <p className="max-w-[16rem] text-[10px] leading-relaxed text-wa-muted">
                Sent server-side through the authenticated backend adapter. Meta tokens never reach the browser.
              </p>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={closeReview} disabled={pending}>
                  {result?.ok ? "Done" : "Cancel"}
                </Button>
                <Button variant="primary" size="sm" onClick={confirmSend} disabled={!canConfirm}>
                  {pending ? "Sending…" : "Confirm & send"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
