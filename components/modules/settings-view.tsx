"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, Check, KeyRound, Lock, Minus, ShieldCheck, UserCheck } from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  DetailList,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
} from "@/components/ui/primitives";
import {
  CAPABILITIES,
  ROLES,
  ROLE_CAPABILITIES,
  guardAction,
  roleLabel,
  type Principal,
  type Role,
} from "@/lib/auth/permissions";
import type { WorkspaceSettings } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const NOTIFICATION_PREFS = [
  { id: "notif-approval", label: "Approval requests assigned to me", description: "Ping when a request needs my decision.", defaultChecked: true },
  { id: "notif-runs", label: "Failed orchestration runs", description: "Alert when a Techie workflow run fails.", defaultChecked: true },
  { id: "notif-integration", label: "Integration health changes", description: "Alert when a connection degrades.", defaultChecked: true },
  { id: "notif-attendance", label: "Attendance exceptions", description: "Daily digest of late arrivals and absences.", defaultChecked: false },
  { id: "notif-inquiries", label: "New inquiries assigned", description: "Ping when an inquiry is assigned to me.", defaultChecked: true },
];

const SECURITY_LINKS = [
  { href: "/integrations", title: "Integrations", description: "Connection health, scopes and server-side credential handling." },
  { href: "/system-health", title: "System Health", description: "Live backend checks and monitoring coverage gaps." },
  { href: "/audit-logs", title: "Audit Logs", description: "Audit trail of attempted and completed actions." },
  { href: "/approvals", title: "Approvals", description: "Human review gates for risky operations." },
];

function validateSettings(form: WorkspaceSettings): Partial<Record<keyof WorkspaceSettings, string>> {
  const errors: Partial<Record<keyof WorkspaceSettings, string>> = {};
  const name = form.workspaceName.trim();
  if (name.length < 2 || name.length > 80) {
    errors.workspaceName = "Workspace name must be between 2 and 80 characters.";
  }
  if (!/^\d{2}:\d{2}\s*[–-]\s*\d{2}:\d{2}$/.test(form.businessHours.trim())) {
    errors.businessHours = "Use the format HH:MM – HH:MM, for example 09:00 – 18:30.";
  }
  if (form.timezone.trim().length < 3) {
    errors.timezone = "Enter a timezone label of at least 3 characters.";
  }
  if (form.language.trim().length < 2) {
    errors.language = "Enter a language of at least 2 characters.";
  }
  return errors;
}

export function SettingsView({
  principal,
  settings,
}: {
  principal: Principal | null;
  settings: WorkspaceSettings;
}) {
  const [form, setForm] = useState<WorkspaceSettings>(settings);
  const [touched, setTouched] = useState<Partial<Record<keyof WorkspaceSettings, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(() => validateSettings(form), [form]);
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(settings), [form, settings]);
  const saveGuard = guardAction(principal, "settings.manage", { apiBacked: false });

  const showError = (field: keyof WorkspaceSettings) => Boolean((touched[field] || submitted) && errors[field]);

  const setField = <K extends keyof WorkspaceSettings>(field: K, value: WorkspaceSettings[K]) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const markTouched = (field: keyof WorkspaceSettings) => {
    setTouched((previous) => ({ ...previous, [field]: true }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Settings"
        title="Workspace settings"
        description="Workspace preferences, roles and permissions, notification preferences, and security entry points. Secrets are configured server-side and never appear in this console."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">Settings values are preview data unless stated otherwise</span>
          </>
        }
      />

      {/* Access & session */}
      <Card className="scroll-mt-24" as="section">
        <div id="access" className="scroll-mt-24">
          <CardHeader
            title="Access & session"
            description="Who is signed in and what each role is allowed to do. The server enforces these capabilities; the UI reflects them and fails closed."
            action={
              <Badge tone={principal ? "success" : "warning"} dot>
                {principal ? roleLabel(principal.role) : "No session"}
              </Badge>
            }
          />
          <div className="mt-4 space-y-4 px-4 sm:px-5">
            {principal ? (
              <DetailList
                items={[
                  { label: "Signed in as", value: principal.name },
                  { label: "Role", value: roleLabel(principal.role) },
                  { label: "Email", value: principal.email ?? "Not provided" },
                ]}
              />
            ) : (
              <Callout tone="warning" title="No authenticated session" icon={<Lock aria-hidden="true" className="h-4 w-4" />}>
                No auth provider is connected to this dashboard yet, so there is no verified principal. Preview modules
                remain readable with clearly labelled sample data, while every state-changing action fails closed. Once
                sign-in is configured, the signed-in user and role appear here.
              </Callout>
            )}

            <section aria-label="Roles and permissions matrix">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow">Roles &amp; permissions</p>
                <span className="text-[11px] text-faint">Allowed capabilities per role</span>
              </div>
              <div className="overflow-x-auto scroll-thin rounded-lg border border-border">
                <table className="w-full border-collapse text-left text-sm" style={{ minWidth: 860 }}>
                  <caption className="sr-only">Role capability matrix</caption>
                  <thead>
                    <tr className="border-b border-border bg-surface-2/60">
                      <th
                        scope="col"
                        className="sticky left-0 z-10 bg-surface-2 px-3 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-faint"
                      >
                        Capability
                      </th>
                      {ROLES.map((role) => (
                        <th
                          key={role.id}
                          scope="col"
                          className={cn(
                            "px-2 py-2.5 text-center font-mono text-[11px] font-medium uppercase tracking-[0.08em]",
                            principal?.role === role.id ? "text-primary" : "text-faint",
                          )}
                          title={role.summary}
                        >
                          {role.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CAPABILITIES.map((capability) => (
                      <tr key={capability.id} className="border-b border-border/70 last:border-0">
                        <th
                          scope="row"
                          className="sticky left-0 z-10 bg-surface px-3 py-2.5 font-normal"
                        >
                          <span className="block text-xs font-medium text-foreground">{capability.label}</span>
                          <span className="block font-mono text-[10px] text-faint">{capability.id}</span>
                        </th>
                        {ROLES.map((role: { id: Role }) => {
                          const allowed = ROLE_CAPABILITIES[role.id].includes(capability.id);
                          return (
                            <td key={role.id} className="px-2 py-2.5 text-center align-middle">
                              {allowed ? (
                                <Check aria-hidden="true" className="mx-auto h-4 w-4 text-success" />
                              ) : (
                                <Minus aria-hidden="true" className="mx-auto h-4 w-4 text-faint" />
                              )}
                              <span className="sr-only">
                                {roleLabel(role.id)}: {allowed ? "allowed" : "not allowed"} for {capability.label}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {ROLES.map((role) => (
                  <li key={role.id} className="rounded-lg border border-border bg-surface-2 px-3 py-2">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <UserCheck aria-hidden="true" className="h-3.5 w-3.5 text-faint" />
                      {role.label}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{role.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <PreviewFootnote>Role definitions are configuration, not preview records. Enforce them server-side when auth is connected.</PreviewFootnote>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-12">
        {/* Workspace settings form */}
        <Card className="xl:col-span-7">
          <CardHeader
            title="Workspace preferences"
            description="Validated locally. Saving is locked until sign-in and a settings API are connected."
            action={dirty ? <Badge tone="warning">Unsaved preview edits</Badge> : <Badge tone="neutral">No local changes</Badge>}
          />
          <form
            className="mt-4 space-y-4 px-4 sm:px-5"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              setSubmitted(true);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="ws-name" className="mb-1 block text-xs font-medium text-foreground">
                  Workspace name
                </label>
                <input
                  id="ws-name"
                  type="text"
                  value={form.workspaceName}
                  onChange={(event) => setField("workspaceName", event.target.value)}
                  onBlur={() => markTouched("workspaceName")}
                  aria-invalid={showError("workspaceName") || undefined}
                  aria-describedby={showError("workspaceName") ? "ws-name-error" : undefined}
                  className="field-input"
                />
                {showError("workspaceName") ? (
                  <p id="ws-name-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">
                    {errors.workspaceName}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="ws-timezone" className="mb-1 block text-xs font-medium text-foreground">
                  Timezone
                </label>
                <input
                  id="ws-timezone"
                  type="text"
                  value={form.timezone}
                  onChange={(event) => setField("timezone", event.target.value)}
                  onBlur={() => markTouched("timezone")}
                  aria-invalid={showError("timezone") || undefined}
                  aria-describedby={showError("timezone") ? "ws-timezone-error" : undefined}
                  className="field-input"
                />
                {showError("timezone") ? (
                  <p id="ws-timezone-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">
                    {errors.timezone}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="ws-hours" className="mb-1 block text-xs font-medium text-foreground">
                  Business hours
                </label>
                <input
                  id="ws-hours"
                  type="text"
                  value={form.businessHours}
                  onChange={(event) => setField("businessHours", event.target.value)}
                  onBlur={() => markTouched("businessHours")}
                  aria-invalid={showError("businessHours") || undefined}
                  aria-describedby={showError("businessHours") ? "ws-hours-error" : "ws-hours-hint"}
                  className="field-input"
                />
                {showError("businessHours") ? (
                  <p id="ws-hours-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">
                    {errors.businessHours}
                  </p>
                ) : (
                  <p id="ws-hours-hint" className="mt-1.5 text-[11px] text-faint">
                    Format: HH:MM – HH:MM
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="ws-week" className="mb-1 block text-xs font-medium text-foreground">
                  Week starts on
                </label>
                <select
                  id="ws-week"
                  value={form.weekStart}
                  onChange={(event) => setField("weekStart", event.target.value as WorkspaceSettings["weekStart"])}
                  className="field-input"
                >
                  <option value="monday">Monday</option>
                  <option value="sunday">Sunday</option>
                </select>
              </div>
              <div>
                <label htmlFor="ws-language" className="mb-1 block text-xs font-medium text-foreground">
                  Language
                </label>
                <input
                  id="ws-language"
                  type="text"
                  value={form.language}
                  onChange={(event) => setField("language", event.target.value)}
                  onBlur={() => markTouched("language")}
                  aria-invalid={showError("language") || undefined}
                  aria-describedby={showError("language") ? "ws-language-error" : undefined}
                  className="field-input"
                />
                {showError("language") ? (
                  <p id="ws-language-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">
                    {errors.language}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-start gap-3 border-t border-border pt-4">
              <Button
                type="submit"
                variant="primary"
                lockReason={saveGuard.reason ?? undefined}
                icon={<ShieldCheck aria-hidden="true" className="h-4 w-4" />}
              >
                Save workspace settings
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setForm(settings);
                  setTouched({});
                  setSubmitted(false);
                }}
                disabled={!dirty}
              >
                Discard local edits
              </Button>
            </div>
            <Callout tone="warning" title="Nothing is saved in preview">
              {saveGuard.detail ?? "Saving settings requires an authenticated principal with settings.manage and a settings API."}{" "}
              Edits above stay in this browser tab only.
            </Callout>
          </form>
          <div className="mt-4">
            <PreviewFootnote>Preview data — the initial workspace values are samples.</PreviewFootnote>
          </div>
        </Card>

        {/* Notifications + security links */}
        <div className="space-y-4 xl:col-span-5">
          <Card>
            <CardHeader
              title="Notification preferences"
              description="Preview of available notification controls. Delivery is not connected."
              action={<PreviewBadge />}
            />
            <ul className="mt-3 divide-y divide-border/70">
              {NOTIFICATION_PREFS.map((pref) => (
                <li key={pref.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                  <input
                    id={pref.id}
                    type="checkbox"
                    defaultChecked={pref.defaultChecked}
                    disabled
                    aria-describedby={`${pref.id}-desc`}
                    className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
                  />
                  <label htmlFor={pref.id} className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Bell aria-hidden="true" className="h-3.5 w-3.5 text-faint" />
                      {pref.label}
                    </span>
                    <span id={`${pref.id}-desc`} className="mt-0.5 block text-xs leading-relaxed text-muted">
                      {pref.description}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="px-4 pb-4 sm:px-5">
              <Callout tone="warning" title="Notification changes are locked">
                No notification delivery API or user profile store is connected, so preferences cannot be saved.
              </Callout>
            </div>
            <PreviewFootnote>Preview data — sample notification preferences.</PreviewFootnote>
          </Card>

          <Card>
            <CardHeader
              title="Security & integration entry points"
              description="Where sensitive configuration lives."
              action={<KeyRound aria-hidden="true" className="h-4 w-4 text-faint" />}
            />
            <ul className="mt-3 divide-y divide-border/70">
              {SECURITY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-2/60 sm:px-5"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-foreground">{link.title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">{link.description}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="px-4 pb-4 sm:px-5">
              <Callout tone="info" title="Secrets stay server-side" icon={<KeyRound aria-hidden="true" className="h-4 w-4" />}>
                API keys, access tokens, passwords and provider credentials are configured in server-side environment
                settings and are never shown, stored or entered in this frontend.
              </Callout>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
