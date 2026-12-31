import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_AGENTS, PREVIEW_WORKFLOWS } from "@/lib/data/preview";
import { AgentsView } from "@/components/modules/agents-view";

export const metadata: Metadata = { title: "AI Agents" };

export default async function AgentsPage() {
  const principal = await getPrincipal();
  return (
    <AgentsView
      principal={principal}
      agents={PREVIEW_AGENTS}
      workflows={PREVIEW_WORKFLOWS.map((workflow) => ({ id: workflow.id, name: workflow.name }))}
    />
  );
}
