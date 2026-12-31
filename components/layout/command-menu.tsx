"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, FileSearch, Search } from "lucide-react";
import type { SearchEntry } from "@/lib/services/shell";
import { cn } from "@/lib/utils";

export function CommandMenu({
  onClose,
  entries,
  isPreview,
}: {
  onClose: () => void;
  entries: SearchEntry[];
  isPreview: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 40);
    const scored = entries
      .map((entry) => {
        const label = entry.label.toLowerCase();
        const sublabel = entry.sublabel.toLowerCase();
        const group = entry.group.toLowerCase();
        let score = -1;
        if (label.startsWith(q)) score = 0;
        else if (label.includes(q)) score = 1;
        else if (group === "pages" && entry.group.toLowerCase().includes(q)) score = 2;
        else if (sublabel.includes(q) || group.includes(q)) score = 3;
        return { entry, score };
      })
      .filter((item) => item.score >= 0)
      .sort((a, b) => a.score - b.score || (a.entry.group === "Pages" ? -1 : 0) - (b.entry.group === "Pages" ? -1 : 0));
    return scored.slice(0, 40).map((item) => item.entry);
  }, [entries, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchEntry[]>();
    for (const entry of filtered) {
      const list = map.get(entry.group) ?? [];
      list.push(entry);
      map.set(entry.group, list);
    }
    return [...map.entries()];
  }, [filtered]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (previous && document.body.contains(previous)) previous.focus();
    };
  }, [onClose]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(filtered.length - 1, 0));

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-option-index="${safeActiveIndex}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [safeActiveIndex, filtered]);

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    onClose();
    router.push(entry.href);
  };

  const move = (delta: number) => {
    if (filtered.length === 0) return;
    setActiveIndex((index) => (index + delta + filtered.length) % filtered.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close search"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-canvas/80 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-pop animate-rise ring-1 ring-brand/10">
        <div className="flex items-center gap-2.5 border-b border-line bg-surface-2/40 px-4">
          <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                move(1);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                move(-1);
              } else if (e.key === "Enter") {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                e.preventDefault();
                go(filtered[safeActiveIndex]);
              }
            }}
            role="combobox"
            aria-label="Search pages, employees, projects, inquiries and tasks"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="command-results"
            aria-activedescendant={filtered[safeActiveIndex] ? `cmd-option-${safeActiveIndex}` : undefined}
            placeholder="Search pages, employees, projects, inquiries and tasks…"
            autoComplete="off"
            spellCheck={false}
            className="h-13 w-full bg-transparent text-sm text-ink placeholder:text-faint focus:outline-none"
          />
          <kbd className="hidden shrink-0 rounded border border-line bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted sm:block">
            ESC
          </kbd>
        </div>

        <div id="command-results" ref={listRef} role="listbox" aria-label="Search results" className="scroll-thin max-h-[52vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center px-3 py-10 text-center">
              <FileSearch className="h-5 w-5 text-faint" aria-hidden="true" />
              <p className="mt-3 text-sm text-muted">
                No matches for <span className="font-medium text-ink">&ldquo;{query}&rdquo;</span>.
              </p>
              <p className="mt-1 text-xs text-faint">Try a page name, employee, project, inquiry reference or task key.</p>
            </div>
          ) : (
            grouped.map(([group, items]) => (
              <div key={group} className="mb-1.5 last:mb-0">
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">{group}</p>
                <ul>
                  {items.map((entry) => {
                    const index = filtered.indexOf(entry);
                    const active = index === safeActiveIndex;
                    return (
                      <li key={entry.id}>
                        <button
                          id={`cmd-option-${index}`}
                          data-option-index={index}
                          type="button"
                          role="option"
                          tabIndex={-1}
                          aria-selected={active}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => go(entry)}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors",
                            active
                              ? "bg-brand/15 text-ink ring-1 ring-inset ring-brand/30"
                              : "text-ink hover:bg-surface-2",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{entry.label}</span>
                            <span className="block truncate text-xs text-muted">{entry.sublabel}</span>
                          </span>
                          {active ? (
                            <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-lavender" aria-hidden="true" />
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-2/50 px-4 py-2 text-[11px] text-faint">
          <span className="inline-flex items-center gap-2">
            <kbd className="rounded border border-line bg-elevated px-1 py-0.5 font-mono text-[10px] text-muted">↑</kbd>
            <kbd className="rounded border border-line bg-elevated px-1 py-0.5 font-mono text-[10px] text-muted">↓</kbd>
            to move
            <kbd className="rounded border border-line bg-elevated px-1 py-0.5 font-mono text-[10px] text-muted">Enter</kbd>
            to open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className={cn("h-1.5 w-1.5 rounded-full", isPreview ? "bg-lavender" : "bg-success")} aria-hidden="true" />
            {isPreview ? "Index includes preview records — entity search API not connected" : "Live index"}
          </span>
        </div>
      </div>
    </div>
  );
}
