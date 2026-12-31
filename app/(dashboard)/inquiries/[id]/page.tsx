import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Mail, Phone } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { InquiryUpdateForm } from "@/components/modules/inquiry-update-form";
import { getEmployees, getInquiries } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { INQUIRY_STATUS_TONE, PRIORITY_TONE } from "@/lib/ui/tones";
import { formatDateTime, titleCase } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inquiries = await getInquiries();
  const inquiry = inquiries.data.find((i) => i.id === id);
  return { title: inquiry ? `${inquiry.ref} · ${inquiry.subject}` : "Inquiry" };
}

export default async function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [inquiries, employees, session] = await Promise.all([getInquiries(), getEmployees(), getSession()]);
  const inquiry = inquiries.data.find((i) => i.id === id);
  if (!inquiry) notFound();

  const canWrite = session.status === "authenticated" && can(session.viewer.role, "inquiries:manage");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Update inquiries".`
      : `${session.reason} Inquiry updates stay locked until an operator session can be verified.`;

  return (
    <div className="space-y-6">
      <Link href="/inquiries" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Inquiries
      </Link>

      <PageHeader
        eyebrow={inquiry.ref}
        title={inquiry.subject}
        description={`Received ${formatDateTime(inquiry.createdAt)} IST · ${titleCase(inquiry.source)} inquiry`}
        badge={
          <>
            <Badge tone={INQUIRY_STATUS_TONE[inquiry.status]}>{titleCase(inquiry.status)}</Badge>
            <Badge tone={PRIORITY_TONE[inquiry.priority]}>{titleCase(inquiry.priority)} priority</Badge>
            <DataSourceBadge source={inquiries.source} state={inquiries.state} reason={inquiries.reason} />
          </>
        }
      />

      {inquiries.source === "preview" || inquiries.warning ? (
        <PreviewNotice reason={inquiries.reason} state={inquiries.state} warning={inquiries.warning} endpoint={ENDPOINTS.inquiries} checkedAt={inquiries.checkedAt} />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Inquiry" description={`From ${inquiry.contactName}`} />
            <CardContent className="space-y-4">
              <div className="grid gap-2 rounded-lg border border-line bg-surface-2 p-3 text-sm sm:grid-cols-2">
                <span className="flex items-center gap-2 break-all text-ink">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {inquiry.email}
                </span>
                <span className="flex items-center gap-2 text-ink">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {inquiry.phone}
                </span>
                <span className="flex items-center gap-2 text-ink sm:col-span-2">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {inquiry.company ?? "Individual inquiry"}
                </span>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Message</p>
                <p className="mt-1.5 whitespace-pre-wrap rounded-lg border border-line bg-surface p-3.5 text-sm leading-relaxed text-ink">
                  {inquiry.message}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Notes" description="Internal notes recorded against this inquiry." action={<Badge tone="neutral">{inquiry.notes.length}</Badge>} />
            <CardContent>
              {inquiry.notes.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted">No notes yet. Add the first note from the update panel.</p>
              ) : (
                <ol className="space-y-3">
                  {inquiry.notes.map((note) => (
                    <li key={note.id} className="rounded-lg border border-line bg-surface-2 px-3.5 py-3">
                      <p className="text-sm leading-relaxed text-ink">{note.body}</p>
                      <p className="mt-1.5 text-[11px] text-faint">
                        {note.author} · {formatDateTime(note.createdAt)} IST
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Triage" description="Status, ownership and notes. Changes are validated and audited server-side." />
            <CardContent>
              <InquiryUpdateForm
                key={`${inquiry.id}-${inquiry.updatedAt}`}
                inquiry={inquiry}
                employees={employees.data}
                canWrite={canWrite}
                permissionMessage={permissionMessage}
              />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 text-xs text-muted">
              <div className="flex justify-between gap-2">
                <span>Assigned to</span>
                <span className="font-medium text-ink">{inquiry.assigneeName ?? "Unassigned"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Last updated</span>
                <span className="font-mono text-ink">{formatDateTime(inquiry.updatedAt)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Reference</span>
                <span className="font-mono text-ink">{inquiry.ref}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
