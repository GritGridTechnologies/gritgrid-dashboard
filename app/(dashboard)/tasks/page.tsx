import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_EMPLOYEES, PREVIEW_PROJECTS, PREVIEW_TASKS, PREVIEW_TODAY } from "@/lib/data/preview";
import { TasksView } from "@/components/modules/tasks-view";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage() {
  const principal = await getPrincipal();
  return (
    <TasksView
      principal={principal}
      tasks={PREVIEW_TASKS}
      projects={PREVIEW_PROJECTS.map((project) => ({ id: project.id, name: project.name }))}
      people={PREVIEW_EMPLOYEES.filter((employee) => employee.status !== "inactive").map((employee) => ({
        id: employee.id,
        name: employee.name,
      }))}
      today={PREVIEW_TODAY}
    />
  );
}
