"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronRight,
  Info,
  LayoutGrid,
  Lock,
  Menu,
  Search,
  X,
} from "lucide-react";
import { NAV_ITEMS, findNavItem } from "@/lib/nav";
import { roleLabel, type Principal } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import { Badge, IconButton } from "@/components/ui/primitives";
import { PreviewSessionProvider } from "@/components/shell/session-context";
import { CommandPalette } from "@/components/shell/command-palette";

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-surface">
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary">
          <LayoutGrid aria-hidden="true" className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="font-mono text-[13px] font-semibold uppercase tracking-[0.18em] text-foreground">GritGrid</p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-faint">Company Console</p>
        </div>
      </div>
      <nav aria-label="Primary" className="min-h-0 flex-1 overflow-y-auto scroll-thin px-2 py-3">
        <p className="eyebrow px-2.5 pb-2">Modules</p>
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-surface-3 text-foreground"
                      : "text-muted hover:bg-surface-2 hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary transition-opacity",
                      active ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <Icon
                    aria-hidden="true"
                    className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-faint group-hover:text-muted")}
                  />
                  <span className="truncate">{item.label}</span>
                  {item.live ? (
                    <span
                      aria-hidden="true"
                      className="ml-auto h-1.5 w-1.5 rounded-full bg-success live-dot"
                      title="Live checks"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="shrink-0 border-t border-border p-3">
        <div className="rounded-lg border border-border bg-surface-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="eyebrow">Environment</span>
            <Badge tone="warning">Preview</Badge>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            No auth provider connected. Writes are disabled or fail closed.
          </p>
          <Link
            href="/system-health"
            onClick={onNavigate}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Live system health
            <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ principal, children }: { principal: Principal | null; children: ReactNode }) {
  const pathname = usePathname();
  const activeItem = findNavItem(pathname);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  return (
    <PreviewSessionProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <div className="flex min-h-screen bg-background">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
          <SidebarContent />
        </aside>

        {mobileNavOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-background/80 backdrop-blur-[2px]"
              aria-hidden="true"
              onClick={() => setMobileNavOpen(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="relative flex h-full w-64 max-w-[85vw] flex-col shadow-2xl"
            >
              <IconButton
                label="Close navigation"
                onClick={() => setMobileNavOpen(false)}
                className="absolute right-2 top-2.5 z-10"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </IconButton>
              <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur sm:px-6 lg:px-8">
            <IconButton
              label="Open navigation"
              className="lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-expanded={mobileNavOpen}
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </IconButton>
            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-faint sm:inline">Console</span>
              <ChevronRight aria-hidden="true" className="hidden h-3.5 w-3.5 text-faint sm:inline" />
              <span className="truncate font-medium text-foreground">{activeItem?.label ?? "Overview"}</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-border-strong bg-surface-2 px-3 text-left text-xs text-faint transition-colors hover:border-primary/40 hover:text-muted md:flex xl:w-72"
              >
                <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 truncate">Search modules and records</span>
                <kbd className="rounded border border-border-strong bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                  ⌘K
                </kbd>
              </button>
              <IconButton label="Search modules and records" className="md:hidden" onClick={() => setPaletteOpen(true)}>
                <Search aria-hidden="true" className="h-4 w-4" />
              </IconButton>
              <Link
                href="/settings#access"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border-strong bg-surface-2 px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
              >
                <Lock aria-hidden="true" className="h-3.5 w-3.5 text-warning" />
                <span className="hidden max-w-[180px] truncate lg:inline">
                  {principal ? `${principal.name} · ${roleLabel(principal.role)}` : "No session"}
                </span>
                <span className="lg:hidden">Access</span>
              </Link>
            </div>
          </header>

          <div className="border-b border-border bg-surface/50">
            <p className="mx-auto flex w-full max-w-[1400px] items-start gap-2 px-4 py-2 text-[11px] leading-relaxed text-muted sm:px-6 lg:px-8">
              <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
              <span>
                <span className="font-medium text-warning">Preview workspace.</span> Every module except System Health
                runs on sample preview data. Mutations are disabled or fail closed — nothing is sent or saved.
              </span>
            </p>
          </div>

          <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-[1400px]">{children}</div>
          </main>

          <footer className="border-t border-border px-4 py-4 text-[11px] text-faint sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-2">
              <span>GritGrid Company Console · internal operations</span>
              <span className="font-mono">
                {principal ? `${principal.name} · ${roleLabel(principal.role)}` : "No authenticated session"}
              </span>
            </div>
          </footer>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </PreviewSessionProvider>
  );
}
