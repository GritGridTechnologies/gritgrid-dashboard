"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import {
  PREVIEW_AGENTS,
  PREVIEW_EMPLOYEES,
  PREVIEW_INQUIRIES,
  PREVIEW_INTEGRATIONS,
  PREVIEW_PROJECTS,
  PREVIEW_TASKS,
  PREVIEW_WORKFLOWS,
} from "@/lib/data/preview";
import { cn } from "@/lib/utils";

interface PaletteEntry {
  id: string;
  label: string;
  hint: string;
  href: string;
  group: "Modules" | "Preview records";
}

function buildEntries(): PaletteEntry[] {
  const modules: PaletteEntry[] = NAV_ITEMS.map((item) => ({
    id: `module-${item.id}`,
    label: item.label,
    hint: item.description,
    href: item.href,
    group: "Modules",
  }));

  const records: PaletteEntry[] = [
    ...PREVIEW_EMPLOYEES.map((employee) => ({
      id: employee.id,
      label: employee.name,
      hint: `${employee.roleTitle} · ${employee.code}`,
      href: "/employees",
    })),
    ...PREVIEW_PROJECTS.map((project) => ({
      id: project.id,
      label: project.name,
      hint: `Project · ${project.code}`,
      href: "/projects",
    })),
    ...PREVIEW_TASKS.map((task) => ({
      id: task.id,
      label: task.title,
      hint: `Task · ${task.code}`,
      href: "/tasks",
    })),
    ...PREVIEW_INQUIRIES.map((inquiry) => ({
      id: inquiry.id,
      label: `${inquiry.code} · ${inquiry.subject}`,
      hint: "Inquiry",
      href: "/inquiries",
    })),
    ...PREVIEW_WORKFLOWS.map((workflow) => ({
      id: workflow.id,
      label: workflow.name,
      hint: "Orchestration workflow",
      href: "/orchestration",
    })),
    ...PREVIEW_AGENTS.map((agent) => ({
      id: agent.id,
      label: agent.name,
      hint: `AI agent · ${agent.role}`,
      href: "/agents",
    })),
    ...PREVIEW_INTEGRATIONS.map((integration) => ({
      id: integration.id,
      label: integration.name,
      hint: `Integration · ${integration.category}`,
      href: "/integrations",
    })),
  ].map((entry) => ({ ...entry, group: "Preview records" as const }));

  return [...modules, ...records];
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const entries = useMemo(buildEntries, []);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return entries.slice(0, 12);
    return entries
      .filter((entry) => `${entry.label} ${entry.hint}`.toLowerCase().includes(needle))
      .slice(0, 14);
  }, [entries, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const select = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    onClose();
    router.push(entry.href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (results.length === 0 ? 0 : (index + 1) % results.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (results.length === 0 ? 0 : (index - 1 + results.length) % results.length));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      select(results[activeIndex]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh] sm:pt-[16vh]">
      <div className="fixed inset-0 bg-background/80 backdrop-blur-[2px]" aria-hidden="true" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search modules and records"
        onKeyDown={onKeyDown}
        className="relative w-full max-w-xl overflow-hidden rounded-xl border border-border-strong bg-surface shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-faint" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={results[activeIndex] ? `${listboxId}-${activeIndex}` : undefined}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search modules and preview records…"
            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-faint focus:outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="hidden shrink-0 rounded border border-border-strong bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-faint sm:inline">
            Esc
          </kbd>
        </div>
        <ul id={listboxId} role="listbox" aria-label="Search results" className="max-h-80 overflow-y-auto scroll-thin py-2">
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-muted">
              No modules or preview records match &ldquo;{query.trim()}&rdquo;.
            </li>
          ) : (
            results.map((entry, index) => {
              const previous = results[index - 1];
              const showGroup = !previous || previous.group !== entry.group;
              const active = index === activeIndex;
              return (
                <li key={entry.id} role="presentation">
                  {showGroup ? (
                    <p className="eyebrow px-4 pb-1 pt-2">{entry.group}</p>
                  ) : null}
                  <div
                    id={`${listboxId}-${index}`}
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      select(entry);
                    }}
                    className={cn(
                      "mx-2 flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm",
                      active ? "bg-surface-3 text-foreground" : "text-muted",
                    )}
                  >
                    <span className="truncate">
                      <span className={cn("block truncate", active && "text-foreground")}>{entry.label}</span>
                      <span className="block truncate text-[11px] text-faint">{entry.hint}</span>
                    </span>
                    {active ? <CornerDownLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-primary" /> : null}
                  </div>
                </li>
              );
            })
          )}
        </ul>
        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[11px] text-faint">
          <span>Records are preview data; modules are live navigation.</span>
          <span className="font-mono">↑↓ navigate · ↵ open</span>
        </div>
      </div>
    </div>
  );
}
