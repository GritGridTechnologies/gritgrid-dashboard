import { NextResponse, type NextRequest } from "next/server";
import { searchBackend } from "@/lib/services/notifications";
import { getShellData } from "@/lib/services/shell";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

/**
 * Server-side global search proxy.
 * GET /api/search?q=<text>
 * Uses the backend `GET /api/search` endpoint when it is verified live;
 * otherwise falls back to the workspace index and labels the result as
 * preview data (never as backend results). Input is validated and bounded.
 */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("q") ?? "";
  const query = raw.trim().slice(0, 80);
  if (query.length < 2) {
    return NextResponse.json(
      { ok: false, error: "Query must be at least 2 characters." },
      { status: 400, headers: NO_STORE },
    );
  }

  const backend = await searchBackend(query);
  if (backend.source === "live") {
    return NextResponse.json(
      {
        ok: true,
        source: "live",
        state: backend.state,
        endpoint: backend.endpoint,
        checkedAt: backend.checkedAt,
        results: backend.data.slice(0, 25),
      },
      { headers: NO_STORE },
    );
  }

  const shell = await getShellData();
  const needle = query.toLowerCase();
  const local = shell.searchIndex
    .filter((entry) => `${entry.label} ${entry.sublabel} ${entry.group}`.toLowerCase().includes(needle))
    .slice(0, 25)
    .map((entry) => ({ ...entry, preview: true }));

  return NextResponse.json(
    {
      ok: true,
      source: "preview",
      state: backend.state,
      endpoint: backend.endpoint,
      checkedAt: backend.checkedAt,
      reason: backend.reason,
      previewLabel: "Preview workspace index — backend search is not connected.",
      results: local,
    },
    { headers: NO_STORE },
  );
}
