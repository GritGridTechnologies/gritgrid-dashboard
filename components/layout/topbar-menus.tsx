"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bell, ChevronDown, CircleUserRound, Lock, Settings, UserRound } from "lucide-react";
import type { ShellData } from "@/lib/services/shell";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";

function useDismiss(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  return ref;
}

function MenuPanel({ children, align = "right" }: { children: ReactNode; align?: "right" | "left" }) {
  return (
    <div
      className={cn(
        "panel-sheen absolute top-[calc(100%+8px)] z-50 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-line/80 bg-surface shadow-pop animate-rise ring-1 ring-white/[0.04]",
        align === "right" ? "right-0" : "left-0",
      )}
    >
      {children}
    </div>
  );
}

export function NotificationsMenu({ notifications }: { notifications: ShellData["notifications"] }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const highCount = notifications.filter((n) => n.tone === "danger").length;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Notifications${notifications.length ? `, ${notifications.length} items` : ""}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative flex h-8.5 w-8.5 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
          open
            ? "border-brand/40 bg-white/[0.07] text-lavender"
            : "border-white/10 bg-white/[0.03] text-muted hover:border-brand/40 hover:bg-white/[0.06] hover:text-lavender",
        )}
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {notifications.length > 0 ? (
          <span
            className={cn(
              "absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[9px] font-semibold text-canvas ring-2 ring-canvas",
              highCount > 0 ? "bg-danger" : "bg-warn",
            )}
            aria-hidden="true"
          >
            {notifications.length}
          </span>
        ) : null}
      </button>
      {open ? (
        <MenuPanel>
          <div className="flex items-center justify-between border-b border-line bg-surface-2/40 px-4 py-3">
            <p className="text-sm font-semibold text-ink">Needs attention</p>
            <Badge tone="neutral">{notifications.length}</Badge>
          </div>
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">Nothing needs your attention right now.</p>
          ) : (
            <ul className="scroll-thin max-h-80 divide-y divide-line overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-elevated/60 focus-visible:outline-none focus-visible:bg-elevated/60"
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        n.tone === "danger" ? "bg-danger" : n.tone === "warn" ? "bg-warn" : "bg-success",
                      )}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">{n.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">{n.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line bg-surface-2/50 px-4 py-2 text-[11px] text-faint">
            Derived from module data in this workspace
          </div>
        </MenuPanel>
      ) : null}
    </div>
  );
}

export function ProfileMenu({ session }: { session: ShellData["session"] }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const label = session.authenticated ? session.name : "Preview session";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-2 rounded-lg border px-1.5 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
          open
            ? "border-brand/40 bg-white/[0.07]"
            : "border-white/10 bg-white/[0.03] hover:border-brand/40 hover:bg-white/[0.06]",
        )}
      >
        {session.authenticated ? (
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-brand/20 text-lavender ring-1 ring-inset ring-brand/35"
            aria-hidden="true"
          >
            <UserRound className="h-4 w-4" />
          </span>
        ) : (
          <GritGridLogo variant="tile" size={28} />
        )}
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-32 truncate text-xs font-semibold text-ink">{label}</span>
          <span className="block text-[10px] text-faint">{session.authenticated ? session.role : "Not signed in"}</span>
        </span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-faint transition-transform", open && "rotate-180 text-lavender")} aria-hidden="true" />
      </button>
      {open ? (
        <MenuPanel>
          <div className="border-b border-line bg-surface-2/40 px-4 py-3.5">
            {session.authenticated ? (
              <>
                <p className="text-sm font-semibold text-ink">{session.name}</p>
                <p className="mt-0.5 truncate text-xs text-muted">{session.email}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge tone="purple">{session.role}</Badge>
                  {session.title ? <span className="truncate text-xs text-faint">{session.title}</span> : null}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <GritGridLogo variant="tile" size={38} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">GritGrid preview session</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-warn">
                      <CircleUserRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      No signed-in account
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted">
                  {session.reason} The workspace is read-only until operator authentication is available from the backend.
                </p>
              </>
            )}
          </div>
          <div className="p-1.5">
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:bg-elevated"
            >
              <Settings className="h-4 w-4 text-accent" aria-hidden="true" />
              Workspace settings
            </Link>
            <Link
              href="/integrations"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:bg-elevated"
            >
              <Lock className="h-4 w-4 text-accent" aria-hidden="true" />
              Connection status
            </Link>
          </div>
          <div className="border-t border-line bg-surface-2/50 px-4 py-2.5 text-[11px] leading-relaxed text-faint">
            Session verification is handled server-side by the GritGrid backend.
          </div>
        </MenuPanel>
      ) : null}
    </div>
  );
}
