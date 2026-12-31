export default function DashboardLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <span className="sr-only">Loading module</span>
      <div className="h-36 animate-pulse rounded-xl border border-border bg-surface" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="h-24 animate-pulse rounded-xl border border-border bg-surface" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface lg:col-span-2" />
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface" />
      </div>
    </div>
  );
}
