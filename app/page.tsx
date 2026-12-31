async function backendHealth(): Promise<string> {
  const base = process.env.GRITGRID_API_BASE_URL;
  if (!base) return "Not configured";
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/health`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    return res.ok ? "Healthy" : `Unhealthy (HTTP ${res.status})`;
  } catch { return "Unreachable"; }
}
export default async function Home() {
  const health = await backendHealth();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">GritGrid Technologies</p>
      <h1 className="mt-4 text-4xl font-bold sm:text-6xl">GritGrid Dashboard</h1>
      <p className="mt-4 max-w-2xl text-slate-300">Foundation deployment. Company modules will be added after architecture review and acceptance.</p>
      <section aria-label="Application status" className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6"><h2 className="font-semibold">Application status</h2><p className="mt-2 text-emerald-300">Online</p></div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6"><h2 className="font-semibold">Backend health</h2><p className="mt-2 text-slate-200">{health}</p></div>
      </section>
    </main>
  );
}
