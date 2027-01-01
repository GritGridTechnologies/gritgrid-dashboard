"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChevronsLeft, ChevronsRight, Menu, Search, X } from "lucide-react";
import { NAV_SECTIONS, activeNavTrail } from "@/lib/nav";
import type { ShellData } from "@/lib/services/shell";
import { cn } from "@/lib/utils";
import { DataSourceBadge } from "@/components/ui/data-source";
import { Badge } from "@/components/ui/badge";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";
import { CommandMenu } from "@/components/layout/command-menu";
import { NotificationsMenu, ProfileMenu } from "@/components/layout/topbar-menus";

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
    <nav aria-label="Primary" className="scroll-thin relative flex-1 overflow-y-auto px-2.5 pb-3 pt-2.5">
      {NAV_SECTIONS.map((section, sIdx) => (
        <div key={section.label} className={cn(sIdx > 0 && "mt-4")}>
          {!collapsed ? (
            <p className="px-2.5 pb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-faint">{section.label}</p>
          ) : (
            sIdx > 0 && <div className="mx-auto mb-2.5 h-px w-7 bg-line/70" aria-hidden="true" />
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
                      "group relative flex items-center gap-2.5 rounded-lg py-[7px] text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
                      collapsed ? "justify-center px-0" : "px-2.5",
                      isActive
                        ? "bg-gradient-to-r from-brand/22 via-brand/8 to-transparent text-ink shadow-[inset_0_0_0_1px_rgba(155,123,247,0.2)]"
                        : "text-muted hover:bg-white/[0.04] hover:text-ink",
                    )}
                  >
                    {isActive ? (
                      <span
                        className="absolute left-0 top-1/2 h-4.5 w-[2.5px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-teal via-lavender-blue to-brand"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "h-[17px] w-[17px] shrink-0 transition-colors",
                        isActive ? "text-lavender" : "text-faint group-hover:text-lavender-blue",
                      )}
                      aria-hidden="true"
                    />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    {isActive && !collapsed ? (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-teal shadow-[0_0_10px_rgba(82,199,194,0.9)]" aria-hidden="true" />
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
          "sidebar-glow fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line/60 bg-sidebar/85 backdrop-blur-2xl transition-[width] duration-200 lg:flex",
          collapsed ? "w-[72px]" : "w-[248px]",
        )}
      >
        <div className={cn("flex h-13 shrink-0 items-center border-b border-line/60 px-4", collapsed && "justify-center px-0")}>
          <Link
            href="/"
            aria-label="GritGrid Dashboard home"
            className={cn(
              "flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
              collapsed && "justify-center",
            )}
          >
            {collapsed ? (
              <GritGridLogo variant="tile" size={34} />
            ) : (
              <GritGridLogo variant="full" size={34} subtitle="Company Ops" />
            )}
          </Link>
        </div>
        <SidebarContent pathname={pathname} collapsed={collapsed} />
        <div className={cn("shrink-0 border-t border-line/60 p-2.5", collapsed && "flex justify-center")}>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className={cn(
              "flex h-8.5 items-center gap-2.5 rounded-lg text-[12px] font-medium text-muted transition-colors hover:bg-white/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
              collapsed ? "w-8.5 justify-center" : "w-full px-2.5",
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
          <div className="sidebar-glow relative flex h-full w-[272px] max-w-[85vw] flex-col border-r border-line/70 bg-sidebar shadow-pop animate-slide-in">
            <div className="flex h-13 shrink-0 items-center justify-between border-b border-line/60 px-4">
              <GritGridLogo variant="full" size={34} subtitle="Company Ops" />
              <button
                ref={mobileCloseRef}
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-muted transition-colors hover:border-brand/40 hover:bg-white/[0.06] hover:text-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <SidebarContent pathname={pathname} collapsed={false} onNavigate={closeMobile} />
            <div className="border-t border-line/60 px-4 py-2.5 text-[10.5px] text-faint">GritGrid Company Dashboard</div>
          </div>
        </div>
      ) : null}

      <div className={cn("flex min-h-dvh flex-col transition-[padding] duration-200", collapsed ? "lg:pl-[72px]" : "lg:pl-[248px]")}>
        <header className="glass-header sticky top-0 z-30 border-b border-line/60">
          <div className="flex h-13 items-center gap-2 px-3.5 sm:gap-2.5 sm:px-5 lg:px-6">
            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-muted transition-colors hover:border-brand/40 hover:bg-white/[0.06] hover:text-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender lg:hidden"
            >
              <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <Link
              href="/"
              aria-label="GritGrid Dashboard home"
              className="hidden shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender sm:flex md:hidden"
            >
              <GritGridLogo variant="tile" size={28} />
            </Link>

            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-[11.5px] md:flex">
              <GritGridLogo variant="mark" size={14} detail="simple" />
              <span className="text-faint">GritGrid</span>
              {trail.section ? (
                <>
                  <span className="text-line-strong" aria-hidden="true">/</span>
                  <span className="hidden truncate text-faint xl:inline">{trail.section}</span>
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
              className="group flex h-8.5 min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] px-2.5 text-left text-[12.5px] text-faint transition-colors hover:border-brand/40 hover:bg-white/[0.06] hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender sm:max-w-sm md:ml-2"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-muted transition-colors group-hover:text-lavender" aria-hidden="true" />
              <span className="truncate">Search workspace…</span>
              <kbd className="ml-auto hidden shrink-0 items-center rounded border border-white/10 bg-white/[0.05] px-1.5 py-px font-mono text-[10px] text-muted md:inline-flex">
                ⌘K
              </kbd>
            </button>

            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
              <span className="hidden items-center gap-1.5 whitespace-nowrap text-[11.5px] text-muted xl:flex">
                <CalendarDays className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
                {shell.today}
              </span>
              <span className="hidden sm:inline-flex">
                <DataSourceBadge source={shell.dataMode} reason={previewReason} />
              </span>
              <span className="inline-flex sm:hidden">
                <DataSourceBadge compact source={shell.dataMode} reason={previewReason} />
              </span>
              <NotificationsMenu notifications={shell.notifications} />
              <ProfileMenu session={shell.session} />
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-3.5 py-5 sm:px-5 lg:px-6 lg:py-6">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>

        <footer className="border-t border-line/50 bg-sidebar/40 px-3.5 py-2.5 sm:px-5 lg:px-6">
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 text-[10.5px] text-faint">
            <span className="inline-flex items-center gap-1.5">
              <GritGridLogo variant="mark" size={13} detail="simple" />
              GritGrid Technologies · dashboard.gritgrid.in
            </span>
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
