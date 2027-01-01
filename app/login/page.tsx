import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleAlert, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";
import { LoginForm } from "@/components/auth/login-form";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth/session";
import { FORGOT_PASSWORD_PATH, OWNER_SETUP_PATH, loginHref, sanitizeNextPath } from "@/lib/auth/policy";
import { checkSignInReadiness, type SignInReadiness } from "@/lib/auth/session-core";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Private sign-in for the GritGrid Technologies company operations dashboard.",
};

export const dynamic = "force-dynamic";

const WORKSPACE_SCOPE = [
  { label: "Workforce", detail: "Employee directory, attendance and shift trends" },
  { label: "Conversations", detail: "WhatsApp threads, inquiries and follow-ups" },
  { label: "Delivery", detail: "Projects, tasks, orchestrations and AI agents" },
  { label: "Governance", detail: "Approvals, audit trail and integration health" },
];

type GateNotice = {
  icon: typeof Lock;
  frame: string;
  accent: string;
  title: string;
  body: string;
};

function gateNotice(readiness: SignInReadiness): GateNotice {
  if (readiness === "not_configured") {
    return {
      icon: Lock,
      frame: "border-warn/25 bg-warn-soft/70",
      accent: "text-warn",
      title: "Sign-in is not configured yet",
      body:
        "This workspace is private, so access stays closed. No sign-in method is enabled on the server yet — the dashboard owner can enable the interim owner sign-in from the Owner setup page below.",
    };
  }

  if (readiness === "unreachable") {
    return {
      icon: CircleAlert,
      frame: "border-danger/25 bg-danger-soft/70",
      accent: "text-danger",
      title: "Sign-in is temporarily unavailable",
      body:
        "Your session could not be verified, so the dashboard stays locked. Try again in a moment, and contact the dashboard owner if this keeps happening.",
    };
  }

  return {
    icon: ShieldCheck,
    frame: "border-brand/30 bg-brand-soft/70",
    accent: "text-lavender",
    title: "Sign in to continue",
    body: "There is no active GritGrid session in this browser. Sign in with your dashboard credentials to open the dashboard.",
  };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = sanitizeNextPath(rawNext);

  const [session, readiness] = await Promise.all([getSession(), checkSignInReadiness()]);
  if (session.status === "authenticated") {
    redirect(nextPath);
  }

  const notice = gateNotice(readiness);
  const NoticeIcon = notice.icon;
  const retryHref = loginHref(nextPath === "/" ? null : nextPath);

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16">
        <section className="hidden lg:block" aria-labelledby="workspace-scope">
          <GritGridLogo variant="full" size={44} subtitle="Company operations" />

          <p className="mt-10 text-[11px] font-semibold uppercase tracking-[0.22em] text-faint">Restricted workspace</p>
          <h2 id="workspace-scope" className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink text-balance">
            The company runs from here. Nobody else gets in.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
            Every page of the GritGrid dashboard is verified against your signed-in operator session before it renders — deep links and data routes included.
          </p>

          <ul className="mt-9 divide-y divide-line/70 border-y border-line/70">
            {WORKSPACE_SCOPE.map((item) => (
              <li key={item.label} className="flex items-baseline gap-4 py-3">
                <span className="w-28 shrink-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-lavender/80">{item.label}</span>
                <span className="text-[13px] leading-relaxed text-muted">{item.detail}</span>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="signin-heading"
          className="glass-panel rounded-2xl border border-line/80 p-6 shadow-pop sm:p-8"
        >
          <div className="flex items-center justify-between gap-3">
            <GritGridLogo variant="full" size={36} subtitle="Company dashboard" />
            <Badge tone="purple">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Private
            </Badge>
          </div>

          <h1 id="signin-heading" className="mt-7 text-2xl font-semibold tracking-tight text-ink text-balance">
            Sign in to GritGrid
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Sign in with your dashboard credentials. The dashboard unlocks only after the server confirms your session.
          </p>

          <div role="status" className={`mt-6 flex items-start gap-3 rounded-xl border px-4 py-3.5 ${notice.frame}`}>
            <NoticeIcon className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${notice.accent}`} aria-hidden="true" />
            <div className="min-w-0">
              <p className={`text-[13px] font-semibold ${notice.accent}`}>{notice.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{notice.body}</p>
              <Link
                href={retryHref}
                className="mt-2 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-lavender-blue transition-colors hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Check again
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <LoginForm nextPath={nextPath} signInReady={readiness === "ready"} />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link
              href={FORGOT_PASSWORD_PATH}
              className="rounded font-semibold text-lavender-blue transition-colors hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Forgot password?
            </Link>
            <Link
              href={OWNER_SETUP_PATH}
              className="rounded text-faint transition-colors hover:text-muted hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Owner setup
            </Link>
          </div>

          {nextPath !== "/" ? (
            <p className="mt-4 text-xs leading-relaxed text-faint">
              After signing in you&apos;ll continue to{" "}
              <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{nextPath}</code>.
            </p>
          ) : null}

          <p className="mt-6 border-t border-line/80 pt-4 text-[11px] leading-relaxed text-faint">
            Sessions are issued and verified server-side by the dashboard and stored in httpOnly cookies. No credentials or tokens are kept in this browser.
          </p>
        </section>
      </div>
    </main>
  );
}
