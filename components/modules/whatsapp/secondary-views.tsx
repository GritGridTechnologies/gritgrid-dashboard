"use client";

import { FileText, FlaskConical } from "lucide-react";
import type { WaConversation, WaMessage, WaTemplate } from "@/lib/domain/types";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { WA_MESSAGE_TONE } from "@/lib/ui/tones";
import { cn, formatDateTime, titleCase } from "@/lib/utils";

const TEMPLATE_TONE: Record<WaTemplate["status"], BadgeTone> = {
  approved: "brand",
  pending: "warn",
  rejected: "danger",
  paused: "neutral",
};

function PreviewStrip({ preview, previewReason, children }: { preview: boolean; previewReason?: string; children: string }) {
  if (!preview) return null;
  return (
    <div
      title={previewReason}
      className="mb-4 flex items-start gap-2 rounded-xl border border-wa-accent/25 bg-wa-accent/10 px-3 py-2 text-[11px] leading-relaxed text-wa-secondary"
    >
      <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wa-accent" aria-hidden="true" />
      <span>
        <span className="font-semibold text-wa-accent-strong">Preview data</span> — {children}
      </span>
    </div>
  );
}

export function TemplatesView({
  templates,
  preview,
  previewReason,
}: {
  templates: WaTemplate[];
  preview: boolean;
  previewReason?: string;
}) {
  return (
    <div className="scroll-thin h-full overflow-y-auto p-3 sm:p-4">
      <PreviewStrip preview={preview} previewReason={previewReason}>
        template names, approval states and variable definitions are sample records.
      </PreviewStrip>
      {templates.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-wa-border bg-wa-panel px-6 py-12 text-center">
          <FileText className="h-5 w-5 text-wa-accent" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-wa-text">No templates available</p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-wa-secondary">
            The templates data source returned no records. Only approved templates can be sent from the composer.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {templates.map((t) => (
            <li key={t.id} className="flex flex-col rounded-xl border border-wa-border bg-wa-panel p-4 card-shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-mono text-sm font-semibold text-wa-text">{t.name}</h3>
                  <p className="mt-0.5 text-[11px] text-wa-secondary">
                    {titleCase(t.category)} · {t.language.toUpperCase()}
                  </p>
                </div>
                <Badge tone={TEMPLATE_TONE[t.status]}>{titleCase(t.status)}</Badge>
              </div>
              <p className="mt-3 flex-1 rounded-lg border border-wa-border bg-wa-chat/70 px-3 py-2.5 text-sm leading-relaxed text-wa-text">
                {t.body}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-wa-muted">Variables</span>
                {t.variables.length === 0 ? (
                  <span className="text-[11px] text-wa-secondary">None</span>
                ) : (
                  t.variables.map((v, i) => (
                    <span
                      key={`${t.id}-${i}`}
                      className="inline-flex items-center rounded-md border border-wa-border bg-wa-chat/60 px-1.5 py-0.5 text-[10px] font-medium text-wa-secondary"
                    >
                      <span className="mr-1 font-mono text-wa-accent-strong">{`{{${i + 1}}}`}</span>
                      {v}
                    </span>
                  ))
                )}
              </div>
              {t.status !== "approved" ? (
                <p className="mt-3 text-[11px] leading-relaxed text-warn">
                  This template is {t.status}. Only approved templates can be sent from the composer.
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MessageLogView({
  messages,
  conversations,
  preview,
  previewReason,
}: {
  messages: WaMessage[];
  conversations: WaConversation[];
  preview: boolean;
  previewReason?: string;
}) {
  const sorted = [...messages].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const nameById = new Map(conversations.map((c) => [c.id, c.contactName]));

  return (
    <div className="scroll-thin h-full overflow-y-auto p-3 sm:p-4">
      <PreviewStrip preview={preview} previewReason={previewReason}>
        message bodies, timestamps and delivery states are sample records.
      </PreviewStrip>
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-wa-border bg-wa-panel px-6 py-12 text-center">
          <FileText className="h-5 w-5 text-wa-accent" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-wa-text">No messages recorded</p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-wa-secondary">
            The message log is empty for the current data source.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-wa-border bg-wa-panel card-shadow">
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
                {sorted.map((m) => (
                  <TR key={m.id}>
                    <TD className="whitespace-nowrap font-mono text-xs text-wa-secondary">{formatDateTime(m.timestamp)}</TD>
                    <TD className="text-wa-text">{nameById.get(m.conversationId) ?? m.conversationId}</TD>
                    <TD className={cn("text-xs", m.direction === "outbound" ? "text-wa-text" : "text-wa-secondary")}>
                      {titleCase(m.direction)}
                    </TD>
                    <TD>
                      <Badge tone={WA_MESSAGE_TONE[m.status]}>{titleCase(m.status)}</Badge>
                    </TD>
                    <TD className="font-mono text-[11px] text-wa-secondary">{m.templateName ?? "—"}</TD>
                    <TD className="max-w-72 truncate text-xs text-wa-secondary">{m.body}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>
        </div>
      )}
    </div>
  );
}
