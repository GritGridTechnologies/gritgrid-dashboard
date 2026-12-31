import { NextResponse } from "next/server";
import { getSystemSnapshot } from "@/lib/data/system";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await getSystemSnapshot();
    const backendDown = snapshot.backend.configured && !snapshot.backend.reachable;
    return NextResponse.json(
      { ok: !backendDown, data: snapshot, error: null },
      { status: backendDown ? 503 : 200, headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        data: null,
        error: {
          code: "internal_error",
          message: "The system snapshot could not be collected on the server.",
        },
      },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }
}
