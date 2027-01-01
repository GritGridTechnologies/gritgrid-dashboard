import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, KeyRound, MailX } from "lucide-react";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";
import { EnvSteps, EnvVar } from "@/components/auth/env-steps";
import { Badge } from "@/components/ui/badge";
import { LOGIN_PATH, OWNER_SETUP_PATH } from "@/lib/auth/policy";

export const metadata: Metadata = {
  title: "Recover owner access",
  description: "How the GritGrid dashboard owner recovers access without an automated email reset.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <section
        aria-labelledby="forgot-password-heading"
        className="glass-panel w-full max-w-2xl rounded-2xl border border-line/80 p-6 shadow-pop sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <GritGridLogo variant="full" size={36} subtitle="Account recovery" />
          <Badge tone="warn">
            <KeyRound className="h-3 w-3" aria-hidden="true" />
            Owner access
          </Badge>
        </div>

        <h1 id="forgot-password-heading" className="mt-7 text-2xl font-semibold tracking-tight text-ink text-balance">
          Recover owner access
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The owner sign-in is a single env-configured credential until the GritGrid backend provides its own accounts.
          Here is exactly what does and does not work today.
        </p>

        <div
          role="note"
          className="mt-5 flex items-start gap-3 rounded-xl border border-warn/25 bg-warn-soft/70 px-4 py-3.5"
        >
          <MailX className="mt-0.5 h-[18px] w-[18px] shrink-0 text-warn" aria-hidden="true" />
          <div className="min-w-0 text-xs leading-relaxed text-muted">
            <p className="text-[13px] font-semibold text-warn">No reset email is sent</p>
            <p className="mt-1">
              There is no mail provider and no account database connected to this dashboard yet, so password reset by
              email is not available. Submitting an email address here would not send anything — this page will not
              pretend otherwise, and it never checks or reveals whether an email matches the owner account.
            </p>
          </div>
        </div>

        <section aria-labelledby="recover-heading" className="mt-7">
          <h2 id="recover-heading" className="text-sm font-semibold text-ink">
            Recovery through Vercel project access
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Only people who can edit this project&apos;s environment variables can recover access. If that is not you,
            ask a teammate on the Vercel team to walk through these steps with you.
          </p>
          <div className="mt-4">
            <EnvSteps
              steps={[
                {
                  title: "Generate a new temporary hash",
                  detail: (
                    <>
                      Open{" "}
                      <Link
                        href={OWNER_SETUP_PATH}
                        className="inline-flex items-center gap-1 font-semibold text-lavender-blue hover:underline"
                      >
                        Owner setup
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>{" "}
                      and create a temporary password hash in your browser. The temporary password itself never leaves
                      that page.
                    </>
                  ),
                },
                {
                  title: "Update the environment variables",
                  detail: (
                    <>
                      In Vercel → <strong className="text-ink">Project Settings → Environment Variables</strong>,
                      replace <EnvVar>GRITGRID_OWNER_PASSWORD_HASH</EnvVar> with the new hash and set{" "}
                      <EnvVar>GRITGRID_OWNER_MUST_CHANGE_PASSWORD</EnvVar> to <EnvVar>true</EnvVar>.
                    </>
                  ),
                },
                {
                  title: "Redeploy",
                  detail:
                    "The redeploy applies the new hash. The previous password and any session signed in with it stop working.",
                },
                {
                  title: "Sign in and choose a permanent password",
                  detail: (
                    <>
                      Sign in at{" "}
                      <Link href={LOGIN_PATH} className="font-semibold text-lavender-blue hover:underline">
                        the sign-in page
                      </Link>{" "}
                      with the temporary password. You will be taken straight to <EnvVar>/set-password</EnvVar> and
                      cannot open the dashboard until you generate your permanent password.
                    </>
                  ),
                },
              ]}
            />
          </div>
        </section>

        <p className="mt-6 border-t border-line/80 pt-4 text-xs leading-relaxed text-faint">
          Email-based reset will be added when the dashboard is connected to a mail provider and account backend. Until
          then, recovering through Vercel access is the intended, secure path.
        </p>

        <div className="mt-5">
          <Link
            href={LOGIN_PATH}
            className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-lavender-blue transition-colors hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
