import { CheckCircle2, CircleAlert, Lock, ServerCrash, ShieldAlert } from "lucide-react";
import type { ActionResult, ActionErrorCode } from "@/lib/auth/guards";
import { Badge } from "@/components/ui/badge";

const CODE_META: Record<ActionErrorCode, { label: string; icon: typeof Lock }> = {
  unauthenticated: { label: "Sign-in required", icon: Lock },
  forbidden: { label: "Permission denied", icon: ShieldAlert },
  not_configured: { label: "Backend not connected", icon: ServerCrash },
  validation: { label: "Check your inputs", icon: CircleAlert },
  backend_unavailable: { label: "Backend unavailable", icon: ServerCrash },
  not_found: { label: "Not found", icon: CircleAlert },
};

/**
 * Renders the typed result of a server action. Permission and
 * not-configured states are shown distinctly from validation errors.
 */
export function ActionFeedback({ result, className }: { result: ActionResult<unknown> | null; className?: string }) {
  if (!result) return null;

  if (result.ok) {
    return (
      <div role="status" className={`flex items-start gap-2.5 rounded-lg border border-brand/20 bg-brand-soft px-3.5 py-2.5 text-sm text-ink ${className ?? ""}`}>
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
        <div>
          <p className="font-medium">{result.message}</p>
          {result.data !== undefined && result.data !== null && typeof result.data === "object" && "auditId" in (result.data as object) ? (
            <p className="mt-0.5 font-mono text-[11px] text-muted">Audit reference: {String((result.data as { auditId: unknown }).auditId)}</p>
          ) : null}
        </div>
      </div>
    );
  }

  const meta = CODE_META[result.code];
  const Icon = meta.icon;
  const toneClass =
    result.code === "forbidden" || result.code === "unauthenticated"
      ? "border-warn/25 bg-warn-soft/70"
      : "border-danger/25 bg-danger-soft/60";

  return (
    <div role="alert" className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm text-ink ${toneClass} ${className ?? ""}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="outline" className="bg-surface/70">
            {meta.label}
          </Badge>
        </div>
        <p className="mt-1 leading-relaxed text-muted">{result.message}</p>
        {result.fieldErrors ? (
          <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-danger">
            {Object.entries(result.fieldErrors).flatMap(([field, errors]) =>
              (errors ?? []).map((err, i) => <li key={`${field}-${i}`}>{field}: {err}</li>),
            )}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
