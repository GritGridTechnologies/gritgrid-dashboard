import type { ReactNode } from "react";

export type EnvStep = { title: string; detail: ReactNode };

export function EnvVar({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink">{children}</code>
  );
}

export function EnvSteps({ steps }: { steps: EnvStep[] }) {
  return (
    <ol className="space-y-3.5">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 font-mono text-[11px] font-semibold text-lavender"
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink">{step.title}</p>
            <div className="mt-0.5 text-xs leading-relaxed text-muted">{step.detail}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
