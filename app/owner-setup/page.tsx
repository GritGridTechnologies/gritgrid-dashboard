import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";
import { OwnerSetupTool } from "@/components/auth/owner-setup-tool";
import { Badge } from "@/components/ui/badge";
import { FORGOT_PASSWORD_PATH, LOGIN_PATH } from "@/lib/auth/policy";

export const metadata: Metadata = {
  title: "Owner setup",
  description: "Generate a temporary owner password hash for the GritGrid dashboard. Runs entirely in your browser.",
  robots: { index: false, follow: false },
};

export default function OwnerSetupPage() {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <section
        aria-labelledby="owner-setup-heading"
        className="glass-panel w-full max-w-2xl rounded-2xl border border-line/80 p-6 shadow-pop sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <GritGridLogo variant="full" size={36} subtitle="Owner setup" />
          <Badge tone="purple">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Owner tooling
          </Badge>
        </div>

        <h1 id="owner-setup-heading" className="mt-7 text-2xl font-semibold tracking-tight text-ink text-balance">
          Create a temporary owner password hash
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The dashboard&apos;s interim owner sign-in stores up to two owners in server environment variables: owner 1
          (the original variables) and an optional owner 2 with its own OWNER2 variables. This page turns a temporary
          password into the hash either owner needs — entirely inside your browser.
        </p>

        <div role="note" className="mt-5 flex items-start gap-3 rounded-xl border border-line bg-surface-2/70 px-4 py-3.5">
          <Lock className="mt-0.5 h-[18px] w-[18px] shrink-0 text-lavender" aria-hidden="true" />
          <div className="min-w-0 text-xs leading-relaxed text-muted">
            <p className="font-semibold text-ink">This page is public and grants nothing.</p>
            <p className="mt-1">
              It is reachable without signing in because it only computes a value in your browser. No password is sent
              here, nothing is stored on the server, and access is only enabled after you update the Vercel environment
              variables and redeploy.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <OwnerSetupTool />
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-4">
          <Link
            href={LOGIN_PATH}
            className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-lavender-blue transition-colors hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            Back to sign in
          </Link>
          <Link
            href={FORGOT_PASSWORD_PATH}
            className="rounded text-xs text-faint transition-colors hover:text-muted hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            Lost access?
          </Link>
        </div>
      </section>
    </main>
  );
}
