import { AlertTriangle, MessageCircle, MessagesSquare, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { WhatsAppWorkspace } from "@/components/modules/whatsapp-workspace";
import { getWhatsAppConversations, getWhatsAppMessages, getWhatsAppTemplates } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

export const metadata = { title: "WhatsApp" };
export const dynamic = "force-dynamic";

export default async function WhatsAppPage() {
  const [conversations, messages, templates, session] = await Promise.all([
    getWhatsAppConversations(),
    getWhatsAppMessages(),
    getWhatsAppTemplates(),
    getSession(),
  ]);

  const source = [conversations, messages, templates].some((s) => s.source === "preview") ? "preview" : "live";
  const previewReason = [conversations, messages, templates].find((s) => s.source === "preview")?.reason;
  const checkedAt = conversations.checkedAt;

  const canSend = session.status === "authenticated" && can(session.viewer.role, "whatsapp:send");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Send WhatsApp messages". Ask an administrator for access.`
      : `${session.reason} Sending requires a verified operator session with the "Send WhatsApp messages" capability.`;

  const openCount = conversations.data.filter((c) => c.status === "open" || c.status === "pending").length;
  const unread = conversations.data.reduce((s, c) => s + c.unread, 0);
  const failed = messages.data.filter((m) => m.status === "failed").length;
  const approvedTemplates = templates.data.filter((t) => t.status === "approved").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customers"
        title="WhatsApp"
        description="Cloud API operations view for conversations, templates and message delivery. Outbound sends are validated, previewed, explicitly confirmed and audited."
        badge={<DataSourceBadge source={source} reason={previewReason} />}
      />

      {source === "preview" ? (
        <PreviewNotice reason={previewReason} endpoint={`${ENDPOINTS.whatsappConversations} · ${ENDPOINTS.whatsappMessages} · ${ENDPOINTS.whatsappTemplates}`} checkedAt={checkedAt} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open conversations" value={openCount} hint={`${conversations.data.length} total threads`} icon={<MessageCircle className="h-4 w-4" aria-hidden="true" />} tone="brand" />
        <StatCard label="Unread inbound" value={unread} hint="Messages awaiting reply" icon={<MessagesSquare className="h-4 w-4" aria-hidden="true" />} tone="navy" />
        <StatCard label="Failed messages" value={failed} hint={failed > 0 ? "Review template approval and sender setup" : "No failed sends in the window"} icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />} tone={failed > 0 ? "danger" : "neutral"} />
        <StatCard label="Approved templates" value={approvedTemplates} hint={`${templates.data.length} templates synced`} icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />} tone="neutral" />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <p>
          <span className="font-semibold text-ink">How sending works:</span> the composer validates the recipient and content in the
          browser and again on the server, shows a preview, then requires explicit confirmation. The server action calls the
          backend endpoint <span className="font-mono text-ink">POST {ENDPOINTS.whatsappMessages}</span> which owns the Meta Cloud
          API credentials. No WhatsApp token is present in frontend code, browser storage, logs or responses, and every attempt is
          recorded in the audit trail.
        </p>
      </div>

      <WhatsAppWorkspace
        conversations={conversations.data}
        messages={messages.data}
        templates={templates.data}
        canSend={canSend}
        permissionMessage={permissionMessage}
      />
    </div>
  );
}
