"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function WhatsAppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[v0] WhatsApp module error:", error.message);
  }, [error]);

  return (
    <div className="space-y-4">
      <ErrorState
        title="WhatsApp could not be loaded"
        description="The WhatsApp module failed to render. Nothing was sent or changed. Retry the request, or check the backend connection if the problem continues."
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
