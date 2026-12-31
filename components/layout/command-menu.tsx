"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, Search } from "lucide-react";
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q
      ? entries.filter(
          (e) =>
            e.label.toLowerCase().includes(q) ||
            e.sublabel.toLowerCase().includes(q) ||
            e.group.toLowerCase().includes(q),
        )
      : entries;
    return pool.slice(0, 40);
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
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    onClose();
    router.push(entry.href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Global search">
      <button type="button" tabIndex={-1} aria-label="Close search" onClick={onClose} className="absolute inset-0 cursor-default bg-navy/45 backdrop-blur-[1px]" />
      <div className="relative w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl animate-rise">
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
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
                setActiveIndex((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                e.preventDefault();
                go(filtered[activeIndex]);
              }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-results"
            aria-activedescendant={filtered[activeIndex] ? `cmd-${filtered[activeIndex].id}` : undefined}
            placeholder="Search employees, projects, inquiries, tasks and pages…"
            className="h-13 w-full bg-transparent text-sm text-ink placeholder:text-faint focus:outline-none"
          />
          <kbd className="hidden rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-faint sm:block">ESC</kbd>
        </div>

        <div id="command-results" role="listbox" className="scroll-thin max-h-[52vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-3 py-10 text-center text-sm text-muted">
              No matches for <span className="font-medium text-ink">&ldquo;{query}&rdquo;</span>.
            </div>
          ) : (
            grouped.map(([group, items]) => (
              <div key={group} className="mb-1.5">
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">{group}</p>
                <ul>
                  {items.map((entry) => {
                    const index = filtered.indexOf(entry);
                    const active = index === activeIndex;
                    return (
                      <li key={entry.id}>
                        <button
                          id={`cmd-${entry.id}`}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => go(entry)}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left",
                            active ? "bg-brand-soft text-ink" : "text-ink hover:bg-surface-2",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{entry.label}</span>
                            <span className="block truncate text-xs text-muted">{entry.sublabel}</span>
                          </span>
                          {active ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" /> : <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-2 px-4 py-2 text-[11px] text-faint">
          <span>Use ↑ ↓ to move, Enter to open</span>
          <span>{isPreview ? "Index includes preview records — entity search API not connected" : "Live index"}</span>
        </div>
      </div>
    </div>
  );
}
