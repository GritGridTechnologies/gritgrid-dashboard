"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight, Menu, PanelLeft, Search, X } from "lucide-react";
import { NAV_SECTIONS, activeNavLabel } from "@/lib/nav";
import type { ShellData } from "@/lib/services/shell";
import { cn } from "@/lib/utils";
import { DataSourceBadge } from "@/components/ui/data-source";
import { Badge } from "@/components/ui/badge";
import { CommandMenu } from "@/components/layout/command-menu";
import { NotificationsMenu, ProfileMenu } from "@/components/layout/topbar-menus";

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5 rounded-lg", compact && "justify-center")} aria-label="GritGrid Dashboard home">
      <span className="grid h-8 w-8 shrink-0 grid-cols-2 gap-[3px] rounded-lg bg-brand p-[6px]" aria-hidden="true">
        <span className="rounded-[2px] bg-white/95" />
        <span className="rounded-[2px] bg-white/55" />
        <span className="rounded-[2px] bg-white/55" />
        <span className="rounded-[2px] bg-white/95" />
      </span>
      {!compact ? (
        <span className="min-w-0 leading-tight">
          <span className="block text-sm font-bold tracking-tight text-white">GritGrid</span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-on-navy-muted">Company Ops</span>
        </span>
      ) : null}
    </Link>
  );
}

function SidebarContent({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Primary" className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
      {NAV_SECTIONS.map((section, sIdx) => (
        <div key={section.label} className={cn(sIdx > 0 && "mt-5")}>
          {!collapsed ? (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-on-navy-muted/70">{section.label}</p>
          ) : (
            sIdx > 0 && <div className="mx-auto mb-3 h-px w-8 bg-white/10" aria-hidden="true" />
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const isActive = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={isActive ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-colors",
                      collapsed ? "justify-center px-0" : "px-3",
                      isActive
                        ? "bg-white/10 text-white"
                        : "text-on-navy-muted hover:bg-white/5 hover:text-on-navy",
                    )}
                  >
                    {isActive ? (
                      <span className="absolute inset-y-1.5 left-0 w-[2.5px] rounded-full bg-brand" aria-hidden="true" />
                    ) : null}
                    <Icon className={cn("h-[18px] w-[18px] shrink-0", isActive ? "text-white" : "text-on-navy-muted group-hover:text-on-navy")} aria-hidden="true" />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    {isActive && !collapsed ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ shell, children }: { shell: ShellData; children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const currentLabel = activeNavLabel(pathname);

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-navy"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col bg-navy transition-[width] duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]",
        )}
      >
        <div className={cn("flex h-15 shrink-0 items-center border-b border-white/8 px-4", collapsed && "justify-center px-0")}>
          <BrandMark compact={collapsed} />
        </div>
        <SidebarContent pathname={pathname} collapsed={collapsed} />
        <div className={cn("shrink-0 border-t border-white/8 p-3", collapsed && "flex justify-center")}>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-lg text-sm font-medium text-on-navy-muted transition-colors hover:bg-white/5 hover:text-on-navy",
              collapsed ? "w-9 justify-center" : "w-full px-3",
            )}
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" aria-hidden="true" /> : <ChevronsLeft className="h-4 w-4" aria-hidden="true" />}
            {!collapsed ? <span>Collapse menu</span> : null}
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" tabIndex={-1} aria-label="Close navigation" onClick={closeMobile} className="absolute inset-0 cursor-default bg-navy/55 backdrop-blur-[1px]" />
          <div className="relative flex h-full w-[280px] flex-col bg-navy shadow-2xl animate-rise">
            <div className="flex h-15 shrink-0 items-center justify-between border-b border-white/8 px-4">
              <BrandMark />
              <button
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-navy-muted hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <SidebarContent pathname={pathname} collapsed={false} onNavigate={closeMobile} />
            <div className="border-t border-white/8 px-4 py-3 text-[11px] text-on-navy-muted">GritGrid Company Dashboard</div>
          </div>
        </div>
      ) : null}

      <div className={cn("flex min-h-dvh flex-col transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]")}>
        <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
          <div className="flex h-15 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <span className="hidden items-center gap-1.5 text-xs text-faint md:flex">
              <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>GritGrid</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-ink">{currentLabel}</span>
            </span>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-line bg-surface-2 px-3 text-left text-sm text-faint transition-colors hover:border-line-strong hover:bg-surface sm:max-w-md"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Search workspace…</span>
              <kbd className="ml-auto hidden shrink-0 rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-faint sm:block">⌘K</kbd>
            </button>

            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
              <span className="hidden sm:inline-flex">
                <DataSourceBadge
                  source={shell.dataMode}
                  reason="At least one module is showing preview data because its backend endpoint is not available yet."
                />
              </span>
              <NotificationsMenu notifications={shell.notifications} />
              <ProfileMenu session={shell.session} />
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>

        <footer className="border-t border-line bg-surface px-4 py-3 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-2 text-[11px] text-faint">
            <span>GritGrid Technologies · dashboard.gritgrid.in</span>
            <span className="inline-flex items-center gap-1.5">
              <Badge tone="outline">v1.0</Badge>
              <span>{shell.dataMode === "live" ? "Connected workspace" : "Preview workspace — connect backend endpoints to go live"}</span>
            </span>
          </div>
        </footer>
      </div>

      {searchOpen ? (
        <CommandMenu onClose={closeSearch} entries={shell.searchIndex} isPreview={shell.searchIsPreview} />
      ) : null}
    </div>
  );
}
