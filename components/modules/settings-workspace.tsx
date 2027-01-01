"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Building2, ShieldCheck } from "lucide-react";
import type { CompanySettings } from "@/lib/domain/types";
import { updateSettings } from "@/lib/actions/settings";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { PermissionDenied } from "@/components/ui/states";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";
import { cn } from "@/lib/utils";

type Section = "company" | "notifications" | "security";

export function SettingsWorkspace({
  settings,
  canWrite,
  permissionMessage,
}: {
  settings: CompanySettings;
  canWrite: boolean;
  permissionMessage: string;
}) {
  const [section, setSection] = useState<Section>("company");

  const tabs: { id: Section; label: string; icon: typeof Building2 }[] = [
    { id: "company", label: "Company profile", icon: Building2 },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-4">
      {!canWrite ? (
        <PermissionDenied
          title="Settings are read-only for this session"
          description={permissionMessage}
        />
      ) : null}

      <div role="tablist" aria-label="Settings sections" className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={section === id}
            onClick={() => setSection(id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
              section === id
                ? "bg-brand/20 text-lavender ring-1 ring-inset ring-brand/30"
                : "text-muted hover:bg-elevated hover:text-ink",
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {section === "company" ? <CompanyForm settings={settings} canWrite={canWrite} /> : null}
      {section === "notifications" ? <NotificationsForm settings={settings} canWrite={canWrite} /> : null}
      {section === "security" ? <SecurityForm settings={settings} canWrite={canWrite} /> : null}
    </div>
  );
}

function useSettingsForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateSettings, null);
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};
  return { state, formAction, pending, errors };
}

function FormFooter({ pending, canWrite, state }: { pending: boolean; canWrite: boolean; state: ReturnType<typeof useSettingsForm>["state"] }) {
  return (
    <>
      <ActionFeedback result={state} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <p className="text-[11px] leading-relaxed text-faint">
          Saved through the authenticated backend settings API. Nothing is stored in the browser.
        </p>
        <Button type="submit" variant="primary" disabled={pending || !canWrite}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </>
  );
}

function CompanyForm({ settings, canWrite }: { settings: CompanySettings; canWrite: boolean }) {
  const { state, formAction, pending, errors } = useSettingsForm();
  const c = settings.company;
  return (
    <Card>
      <CardHeader title="Company profile" description="Legal and contact details shown across the dashboard and notifications." />
      <CardContent>
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-line bg-surface-2/50 px-3 py-3">
          <GritGridLogo variant="tile" size={46} label="GritGrid company logo" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{c.legalName}</p>
            <p className="truncate text-xs text-muted">Workspace brand identity · {c.domain}</p>
          </div>
          <Badge tone="outline" className="ml-auto hidden shrink-0 sm:inline-flex">
            Company logo
          </Badge>
        </div>
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="section" value="company" />
          <fieldset disabled={!canWrite} className="grid gap-4 sm:grid-cols-2">
            <Field label="Legal name" htmlFor="set-legalName" required error={errors.legalName}>
              <Input id="set-legalName" name="legalName" defaultValue={c.legalName} maxLength={120} required />
            </Field>
            <Field label="Display name" htmlFor="set-displayName" required error={errors.displayName}>
              <Input id="set-displayName" name="displayName" defaultValue={c.displayName} maxLength={80} required />
            </Field>
            <Field label="Primary domain" htmlFor="set-domain" required error={errors.domain}>
              <Input id="set-domain" name="domain" defaultValue={c.domain} maxLength={120} required />
            </Field>
            <Field label="Support email" htmlFor="set-supportEmail" required error={errors.supportEmail}>
              <Input id="set-supportEmail" name="supportEmail" type="email" defaultValue={c.supportEmail} maxLength={254} required />
            </Field>
            <Field label="Timezone" htmlFor="set-timezone" required error={errors.timezone}>
              <Select id="set-timezone" name="timezone" defaultValue={c.timezone}>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
              </Select>
            </Field>
            <Field label="Currency" htmlFor="set-currency" required error={errors.currency}>
              <Select id="set-currency" name="currency" defaultValue={c.currency}>
                <option value="INR">INR — Indian Rupee</option>
                <option value="USD">USD — US Dollar</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GBP">GBP — Pound Sterling</option>
                <option value="AED">AED — UAE Dirham</option>
                <option value="SGD">SGD — Singapore Dollar</option>
              </Select>
            </Field>
            <Field label="Phone" htmlFor="set-phone" required error={errors.phone}>
              <Input id="set-phone" name="phone" defaultValue={c.phone} maxLength={24} required />
            </Field>
            <Field label="Registered address" htmlFor="set-address" required error={errors.address} className="sm:col-span-2">
              <Input id="set-address" name="address" defaultValue={c.address} maxLength={200} required />
            </Field>
          </fieldset>
          <FormFooter pending={pending} canWrite={canWrite} state={state} />
        </form>
      </CardContent>
    </Card>
  );
}

function NotificationsForm({ settings, canWrite }: { settings: CompanySettings; canWrite: boolean }) {
  const { state, formAction, pending, errors } = useSettingsForm();
  const n = settings.notifications;
  return (
    <Card>
      <CardHeader title="Notifications" description="Choose which operational events notify the team." />
      <CardContent>
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="section" value="notifications" />
          <fieldset disabled={!canWrite} className="space-y-3">
            <Checkbox id="set-approvalRequests" name="approvalRequests" label="Approval requests" description="Notify approvers when a new request enters the queue." defaultChecked={n.approvalRequests} />
            <Checkbox id="set-workflowFailures" name="workflowFailures" label="Workflow failures" description="Notify the on-call operator when a Techie run fails." defaultChecked={n.workflowFailures} />
            <Checkbox id="set-inquiryAssignment" name="inquiryAssignment" label="Inquiry assignment" description="Notify the assignee when an inquiry is assigned to them." defaultChecked={n.inquiryAssignment} />
            <Checkbox id="set-attendanceAnomalies" name="attendanceAnomalies" label="Attendance anomalies" description="Include flagged attendance anomalies in the supervisor digest." defaultChecked={n.attendanceAnomalies} />
            <Checkbox id="set-weeklyDigest" name="weeklyDigest" label="Weekly operations digest" description="Email a weekly summary of the modules you select on the backend." defaultChecked={n.weeklyDigest} />
            <Field label="Digest recipients" htmlFor="set-digestRecipients" required error={errors.digestRecipients} hint="Comma-separated email addresses." className="pt-2">
              <Input id="set-digestRecipients" name="digestRecipients" defaultValue={n.digestRecipients} maxLength={400} required />
            </Field>
          </fieldset>
          <FormFooter pending={pending} canWrite={canWrite} state={state} />
        </form>
      </CardContent>
    </Card>
  );
}

function SecurityForm({ settings, canWrite }: { settings: CompanySettings; canWrite: boolean }) {
  const { state, formAction, pending, errors } = useSettingsForm();
  const s = settings.security;
  return (
    <Card>
      <CardHeader title="Security" description="Session and access controls enforced by the backend. Secrets are never managed here." />
      <CardContent>
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="section" value="security" />
          <fieldset disabled={!canWrite} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Session timeout (minutes)" htmlFor="set-sessionTimeout" required error={errors.sessionTimeoutMinutes} hint="Between 5 and 480 minutes.">
                <Input id="set-sessionTimeout" name="sessionTimeoutMinutes" type="number" min={5} max={480} defaultValue={s.sessionTimeoutMinutes} required />
              </Field>
              <Field label="Audit retention (days)" htmlFor="set-auditRetention" required error={errors.auditRetentionDays} hint="Between 30 and 3650 days.">
                <Input id="set-auditRetention" name="auditRetentionDays" type="number" min={30} max={3650} defaultValue={s.auditRetentionDays} required />
              </Field>
            </div>
            <Checkbox id="set-requireMfa" name="requireMfa" label="Require multi-factor authentication" description="Operators must complete a second factor before sensitive actions." defaultChecked={s.requireMfa} />
            <Checkbox id="set-ipAllowlist" name="ipAllowlistEnabled" label="IP allowlist for admin role" description="Restrict admin sessions to approved network ranges. Coordinate with the backend before enabling." defaultChecked={s.ipAllowlistEnabled} />
          </fieldset>
          <FormFooter pending={pending} canWrite={canWrite} state={state} />
        </form>
      </CardContent>
    </Card>
  );
}
