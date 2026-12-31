import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_PROJECTS, PREVIEW_TASKS } from "@/lib/data/preview";
import { ProjectsView } from "@/components/modules/projects-view";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const principal = await getPrincipal();
  return <ProjectsView principal={principal} projects={PREVIEW_PROJECTS} tasks={PREVIEW_TASKS} />;
}
