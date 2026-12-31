"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[v0] Dashboard route error:", error.message);
  }, [error]);

  return (
    <div className="space-y-4">
      <ErrorState
        title="This view could not be loaded"
        description="An unexpected error occurred while rendering this module. Nothing was changed. You can retry the request below."
      />
      <div className="flex justify-center">
        <Button variant="secondary" onClick={() => reset()}>
          Try again
        </Button>
      </div>
      {error.digest ? <p className="text-center font-mono text-[11px] text-faint">Reference: {error.digest}</p> : null}
    </div>
  );
}
