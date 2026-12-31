import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_QUEUES, PREVIEW_RUNS, PREVIEW_WORKFLOWS } from "@/lib/data/preview";
import { OrchestrationView } from "@/components/modules/orchestration-view";

export const metadata: Metadata = { title: "Orchestration" };

export default async function OrchestrationPage() {
  const principal = await getPrincipal();
  return (
    <OrchestrationView
      principal={principal}
      workflows={PREVIEW_WORKFLOWS}
      runs={PREVIEW_RUNS}
      queues={PREVIEW_QUEUES}
    />
  );
}
