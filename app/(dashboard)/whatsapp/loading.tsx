export default function WhatsAppLoading() {
  return (
    <div
      className="flex h-[calc(100dvh-11.5rem)] min-h-[480px] flex-col gap-3 lg:h-[calc(100dvh-10.5rem)]"
      aria-busy="true"
      aria-label="Loading WhatsApp workspace"
    >
      <div className="flex shrink-0 items-center gap-3">
        <div className="h-3 w-20 animate-pulse rounded bg-elevated" />
        <div className="h-7 w-32 animate-pulse rounded-lg bg-elevated" />
        <div className="h-5 w-24 animate-pulse rounded-md bg-elevated/80" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_300px]">
        <div className="hidden min-h-0 flex-col gap-3 border-r border-line p-3 md:flex">
          <div className="h-9 animate-pulse rounded-lg bg-elevated" />
          <div className="flex gap-1.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-6 w-14 animate-pulse rounded-full bg-elevated/80" />
            ))}
          </div>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 py-1.5">
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-elevated" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-28 animate-pulse rounded bg-elevated" />
                <div className="h-2.5 w-full animate-pulse rounded bg-elevated/70" />
              </div>
            </div>
          ))}
        </div>
        <div className="wa-chat-backdrop flex min-h-0 flex-col">
          <div className="flex h-15 shrink-0 items-center gap-3 border-b border-wa-border bg-wa-panel px-4">
            <div className="h-9 w-9 animate-pulse rounded-full bg-wa-elevated" />
            <div className="space-y-1.5">
              <div className="h-3 w-32 animate-pulse rounded bg-wa-elevated" />
              <div className="h-2.5 w-40 animate-pulse rounded bg-wa-elevated/70" />
            </div>
          </div>
          <div className="flex-1 space-y-3 p-5" aria-hidden="true">
            <div className="h-9 w-2/3 animate-pulse rounded-2xl bg-wa-incoming/70" />
            <div className="ml-auto h-9 w-1/2 animate-pulse rounded-2xl bg-wa-outgoing/60" />
            <div className="h-9 w-3/5 animate-pulse rounded-2xl bg-wa-incoming/70" />
          </div>
          <div className="h-20 shrink-0 animate-pulse border-t border-wa-border bg-wa-panel" />
        </div>
        <div className="hidden min-h-0 flex-col gap-3 border-l border-line bg-wa-panel p-4 xl:flex">
          <div className="h-4 w-32 animate-pulse rounded bg-wa-elevated" />
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 animate-pulse rounded-full bg-wa-elevated" />
            <div className="space-y-2">
              <div className="h-3 w-28 animate-pulse rounded bg-wa-elevated" />
              <div className="h-2.5 w-24 animate-pulse rounded bg-wa-elevated/70" />
            </div>
          </div>
          <div className="h-8 w-full animate-pulse rounded-lg bg-wa-elevated/70" />
          <div className="h-24 w-full animate-pulse rounded-lg bg-wa-elevated/50" />
          <div className="h-24 w-full animate-pulse rounded-lg bg-wa-elevated/40" />
        </div>
      </div>
    </div>
  );
}
