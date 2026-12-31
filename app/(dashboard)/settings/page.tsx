import Link from "next/link";
import { KeyRound, Plug } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { SettingsWorkspace } from "@/components/modules/settings-workspace";
import { getSettings } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [settings, session] = await Promise.all([getSettings(), getSession()]);
  const canWrite = session.status === "authenticated" && can(session.viewer.role, "settings:manage");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Change settings". You can review values but not save changes.`
      : `${session.reason} Settings are read-only until an operator session with the "Change settings" capability can be verified.`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Settings"
        description="Company profile, notification preferences and security controls. Only values supported by the backend settings API are editable here."
        badge={<DataSourceBadge source={settings.source} state={settings.state} reason={settings.reason} />}
      />
      {settings.source === "preview" || settings.warning ? (
        <PreviewNotice
          reason={settings.reason}
          state={settings.state}
          warning={settings.warning}
          endpoint={`${ENDPOINTS.settings} (GET and PATCH)`}
          checkedAt={settings.checkedAt}
        />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <SettingsWorkspace settings={settings.data} canWrite={canWrite} permissionMessage={permissionMessage} />
        </div>
        <aside className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-muted" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-ink">Secrets</h2>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                API keys, WhatsApp tokens and session secrets are configured directly in the hosting environment and are never
                entered, displayed or stored in this dashboard.
              </p>
              <Link href="/integrations" className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-accent hover:text-lavender hover:underline">
                <Plug className="h-3.5 w-3.5" aria-hidden="true" />
                View connection status
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-5 text-xs leading-relaxed text-muted">
              <h2 className="text-sm font-semibold text-ink">Access model</h2>
              <p>
                <span className="font-mono text-ink">admin</span> — full access including employees and settings.
              </p>
              <p>
                <span className="font-mono text-ink">operations</span> — messaging, inquiries, projects, tasks, workflows, approvals and audit.
              </p>
              <p>
                <span className="font-mono text-ink">viewer</span> — read-only.
              </p>
              <p>Roles are assigned by the backend and verified on every mutation.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
