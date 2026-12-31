"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/states";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[gritgrid] dashboard route error", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl py-10">
      <ErrorState
        title="This module could not be displayed"
        description="An unexpected error interrupted rendering. No data was changed. You can retry, or move to another module from the sidebar."
        onRetry={reset}
      />
    </div>
  );
}
