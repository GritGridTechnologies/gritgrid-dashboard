import { ShieldAlert } from "lucide-react";
import { CopyButton } from "@/components/auth/copy-button";

/**
 * Shows a freshly derived password hash exactly once. It only lives in this
 * component's memory — nothing is stored or sent anywhere.
 */
export function GeneratedHash({ hash, nextStep }: { hash: string; nextStep: string }) {
  return (
    <div className="rounded-xl border border-warn/25 bg-warn-soft/60 p-4">
      <p className="flex items-start gap-2 text-[13px] font-semibold text-warn">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Copy this hash now — it is shown once and cannot be recovered
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">
        The hash is what the server checks passwords against. Treat it as a secret: never commit it, send it in chat, or
        share it. {nextStep}
      </p>
      <code
        aria-label="Generated password hash"
        className="mt-3 block max-h-40 select-all overflow-auto break-all rounded-lg border border-line bg-surface-2 px-3 py-2.5 font-mono text-[11px] leading-relaxed text-ink"
      >
        {hash}
      </code>
      <div className="mt-3">
        <CopyButton value={hash} label="Copy hash" />
      </div>
    </div>
  );
}
