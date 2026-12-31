"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChevronsLeft, ChevronsRight, Menu, PanelLeft, Search, X } from "lucide-react";
import { NAV_SECTIONS, activeNavTrail } from "@/lib/nav";
import type { ShellData } from "@/lib/services/shell";
import { cn } from "@/lib/utils";
import { DataSourceBadge } from "@/components/ui/data-source";
import { Badge } from "@/components/ui/badge";
import { CommandMenu } from "@/components/layout/command-menu";
import { NotificationsMenu, ProfileMenu } from "@/components/layout/topbar-menus";

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
        compact && "justify-center",
      )}
      aria-label="GritGrid Dashboard home"
    >
      <span className="brand-mark grid h-8 w-8 shrink-0 grid-cols-2 gap-[3px] rounded-[10px] p-[6px]" aria-hidden="true">
        <span className="rounded-[2px] bg-on-brand/95" />
        <span className="rounded-[2px] bg-on-brand/55" />
        <span className="rounded-[2px] bg-on-brand/55" />
        <span className="rounded-[2px] bg-on-brand/95" />
      </span>
      {!compact ? (
        <span className="min-w-0 leading-tight">
          <span className="block text-sm font-semibold tracking-tight text-ink">GritGrid</span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Company Ops</span>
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
    <nav aria-label="Primary" className="scroll-thin relative flex-1 overflow-y-auto px-3 pb-4 pt-3">
      {NAV_SECTIONS.map((section, sIdx) => (
        <div key={section.label} className={cn(sIdx > 0 && "mt-5")}>
          {!collapsed ? (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">{section.label}</p>
          ) : (
            sIdx > 0 && <div className="mx-auto mb-3 h-px w-8 bg-line/70" aria-hidden="true" />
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
                    aria-label={collapsed ? item.label : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
                      collapsed ? "justify-center px-0" : "px-3",
                      isActive
                        ? "bg-gradient-to-r from-brand/25 via-brand/12 to-brand/5 text-lavender ring-1 ring-inset ring-brand/30"
                        : "text-muted hover:bg-elevated/60 hover:text-ink",
                    )}
                  >
                    {isActive ? (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-lavender to-brand"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0 transition-colors",
                        isActive ? "text-lavender" : "text-faint group-hover:text-lavender",
                      )}
                      aria-hidden="true"
                    />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    {isActive && !collapsed ? (
                      <span
                        className="ml-auto h-1.5 w-1.5 rounded-full bg-lavender shadow-[0_0_10px_rgba(210,193,255,0.85)]"
                        aria-hidden="true"
                      />
                    ) : null}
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
  // Overlay state is tagged with the route it was opened on, so any navigation
  // instantly dismisses the drawer/search without a blocking overlay or an effect.
  const [overlayState, setOverlayState] = useState<{ mobile: boolean; search: boolean; path: string }>({
    mobile: false,
    search: false,
    path: pathname,
  });
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  const mobileOpen = overlayState.mobile && overlayState.path === pathname;
  const searchOpen = overlayState.search && overlayState.path === pathname;

  const setMobileOpen = useCallback(
    (open: boolean) => setOverlayState((state) => ({ mobile: open, search: open ? false : state.search, path: pathname })),
    [pathname],
  );
  const setSearchOpen = useCallback(
    (open: boolean) => setOverlayState((state) => ({ mobile: open ? false : state.mobile, search: open, path: pathname })),
    [pathname],
  );
  const closeSearch = useCallback(() => setSearchOpen(false), [setSearchOpen]);
  const closeMobile = useCallback(() => setMobileOpen(false), [setMobileOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(!searchOpen);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeButton = mobileCloseRef.current;
    const trigger = mobileTriggerRef.current;
    document.body.style.overflow = "hidden";
    closeButton?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [mobileOpen, setMobileOpen]);

  const trail = activeNavTrail(pathname);
  const previewReason = "At least one module is showing preview data because its backend endpoint is not available yet.";

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:border focus:border-brand/50 focus:bg-elevated focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-lavender"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sidebar-glow fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line/80 bg-sidebar transition-[width] duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]",
        )}
      >
        <div className={cn("flex h-15 shrink-0 items-center border-b border-line/70 px-4", collapsed && "justify-center px-0")}>
          <BrandMark compact={collapsed} />
        </div>
        <SidebarContent pathname={pathname} collapsed={collapsed} />
        <div className={cn("shrink-0 border-t border-line/70 p-3", collapsed && "flex justify-center")}>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-lg text-sm font-medium text-muted transition-colors hover:bg-elevated/70 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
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
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close navigation"
            onClick={closeMobile}
            className="absolute inset-0 cursor-default bg-canvas/80 backdrop-blur-sm"
          />
          <div className="sidebar-glow relative flex h-full w-[288px] max-w-[85vw] flex-col border-r border-line bg-sidebar shadow-pop animate-slide-in">
            <div className="flex h-15 shrink-0 items-center justify-between border-b border-line/70 px-4">
              <BrandMark />
              <button
                ref={mobileCloseRef}
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line/70 text-muted transition-colors hover:border-brand/40 hover:bg-elevated hover:text-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <SidebarContent pathname={pathname} collapsed={false} onNavigate={closeMobile} />
            <div className="border-t border-line/70 px-4 py-3 text-[11px] text-faint">GritGrid Company Dashboard</div>
          </div>
        </div>
      ) : null}

      <div className={cn("flex min-h-dvh flex-col transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]")}>
        <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/80 backdrop-blur-xl supports-[backdrop-filter]:bg-canvas/70">
          <div className="flex h-15 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line/80 bg-surface/60 text-muted transition-colors hover:border-brand/40 hover:bg-elevated hover:text-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-xs md:flex">
              <PanelLeft className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
              <span className="text-muted">GritGrid</span>
              {trail.section ? (
                <>
                  <span className="text-line-strong" aria-hidden="true">/</span>
                  <span className="hidden truncate text-muted xl:inline">{trail.section}</span>
                </>
              ) : null}
              <span className="text-line-strong" aria-hidden="true">/</span>
              <span className="truncate font-medium text-ink" aria-current="page">{trail.label}</span>
            </nav>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search workspace"
              aria-haspopup="dialog"
              className="group flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-line/80 bg-surface/70 px-3 text-left text-sm text-faint transition-colors hover:border-brand/40 hover:bg-elevated hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender sm:max-w-md md:ml-2"
            >
              <Search className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-lavender" aria-hidden="true" />
              <span className="truncate">Search workspace…</span>
              <kbd className="ml-auto hidden shrink-0 items-center rounded border border-line bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted md:inline-flex">
                ⌘K
              </kbd>
            </button>

            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
              <span className="hidden items-center gap-1.5 whitespace-nowrap text-xs text-muted xl:flex">
                <CalendarDays className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
                {shell.today}
              </span>
              <span className="hidden sm:inline-flex">
                <DataSourceBadge source={shell.dataMode} state={shell.dataMode === "live" ? "live" : "preview"} reason={previewReason} />
              </span>
              <div className="md:hidden">
                <DataSourceBadge compact source={shell.dataMode} state={shell.dataMode === "live" ? "live" : "preview"} reason={previewReason} />
              </div>
              <NotificationsMenu notifications={shell.notifications} source={shell.notificationsSource} />
              <ProfileMenu session={shell.session} />
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>

        <footer className="border-t border-line/70 bg-sidebar/50 px-4 py-3 sm:px-6 lg:px-8">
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
