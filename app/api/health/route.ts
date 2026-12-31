import { NextResponse } from "next/server";
import { buildServiceChecks, getHealth } from "@/lib/services/health";

export const dynamic = "force-dynamic";

/**
 * Sanitised health payload for the System Health panel. Runs the live probe
 * server-side and never includes credentials, headers or backend URLs that
 * are not already part of the public contract.
 */
export async function GET() {
  const health = await getHealth();
  const checks = buildServiceChecks(health);
  return NextResponse.json(
    { health, checks, ranAt: new Date().toISOString() },
    { headers: { "cache-control": "no-store" } },
  );
}
