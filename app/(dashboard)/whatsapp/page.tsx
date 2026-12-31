import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { WhatsAppWorkspace } from "@/components/modules/whatsapp/whatsapp-workspace";
import {
  getInquiries,
  getWhatsAppConversations,
  getWhatsAppMessages,
  getWhatsAppTemplates,
} from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { aggregateProvenance } from "@/lib/services/provenance";

export const metadata = { title: "WhatsApp" };
export const dynamic = "force-dynamic";

export default async function WhatsAppPage() {
  const [conversations, messages, templates, inquiries, session] = await Promise.all([
    getWhatsAppConversations(),
    getWhatsAppMessages(),
    getWhatsAppTemplates(),
    getInquiries(),
    getSession(),
  ]);

  const sources = [conversations, messages, templates];
  const aggregateState = aggregateProvenance(sources.map((s) => s.state));
  const source = aggregateState === "live" ? "live" : "preview";
  const previewReason = sources.find((s) => s.source === "preview")?.reason;
  const checkedAt = conversations.checkedAt;

  const canSend = session.status === "authenticated" && can(session.viewer.role, "whatsapp:send");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Send WhatsApp messages". Ask an administrator for access.`
      : `${session.reason} Sending requires a verified operator session with the "Send WhatsApp messages" capability.`;

  return (
    <div className="flex h-[calc(100dvh-11.5rem)] min-h-[480px] flex-col gap-3 lg:h-[calc(100dvh-10.5rem)]">
      <header className="flex min-w-0 shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="hidden h-4 w-px bg-gradient-to-b from-wa-accent to-transparent sm:block" aria-hidden="true" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">Customers</p>
          <span className="text-line-strong" aria-hidden="true">
            /
          </span>
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">WhatsApp</h1>
          <DataSourceBadge source={source} state={aggregateState} reason={previewReason} />
        </div>
        <p className="hidden min-w-0 flex-1 truncate text-right text-xs text-muted lg:block">
          Conversation workspace for the WhatsApp Cloud API. Outbound sends are validated, previewed, explicitly confirmed and
          audited.
        </p>
      </header>

      {source === "preview" ? (
        <PreviewNotice
          className="hidden shrink-0 xl:block"
          reason={previewReason}
          state={aggregateState}
          endpoint={`${ENDPOINTS.whatsappConversations} · ${ENDPOINTS.whatsappMessages} · ${ENDPOINTS.whatsappTemplates}`}
          checkedAt={checkedAt}
        />
      ) : null}

      <div className="min-h-0 flex-1">
        <WhatsAppWorkspace
          conversations={conversations.data}
          messages={messages.data}
          templates={templates.data}
          inquiries={inquiries.data}
          canSend={canSend}
          permissionMessage={permissionMessage}
          preview={source === "preview"}
          previewReason={previewReason}
          endpoints={{
            conversations: ENDPOINTS.whatsappConversations,
            messages: ENDPOINTS.whatsappMessages,
            templates: ENDPOINTS.whatsappTemplates,
          }}
          nowIso={new Date().toISOString()}
        />
      </div>
    </div>
  );
}
