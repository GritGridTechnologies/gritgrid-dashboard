import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, KeyRound, MailX } from "lucide-react";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";
import { EnvSteps, EnvVar } from "@/components/auth/env-steps";
import { Badge } from "@/components/ui/badge";
import { LOGIN_PATH, OWNER_SETUP_PATH } from "@/lib/auth/policy";

export const metadata: Metadata = {
  title: "Recover owner access",
  description: "How the GritGrid dashboard owners recover access without an automated email reset.",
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
          Owner sign-in is configured through server environment variables: owner 1 (the original owner) and an
          optional owner 2, each with their own email, password hash and must-change flag. Here is exactly what does and
          does not work today for either owner.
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
              email is not available for either owner. Submitting an email address here would not send anything — this
              page will not pretend otherwise, and it never checks or reveals whether an email matches an owner account.
            </p>
          </div>
        </div>

        <section aria-labelledby="recover-heading" className="mt-7">
          <h2 id="recover-heading" className="text-sm font-semibold text-ink">
            Recovery through Vercel project access
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Only people who can edit this project&apos;s environment variables can recover access. Each owner has a
            separate set of variables and separate sessions, so recovering one owner leaves the other owner&apos;s
            password and sessions working. If Vercel access is not yours, ask a teammate on the Vercel team to walk
            through these steps with you.
          </p>

          <h3 className="mt-5 text-[13px] font-semibold text-ink">Owner 1 — original variables</h3>
          <div className="mt-3">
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
                  title: "Update owner 1's environment variables",
                  detail: (
                    <>
                      In Vercel → <strong className="text-ink">Project Settings → Environment Variables</strong>,
                      replace <EnvVar>GRITGRID_OWNER_PASSWORD_HASH</EnvVar> with the new hash and set{" "}
                      <EnvVar>GRITGRID_OWNER_MUST_CHANGE_PASSWORD</EnvVar> to <EnvVar>true</EnvVar>. Leave{" "}
                      <EnvVar>GRITGRID_OWNER_EMAIL</EnvVar> as it is.
                    </>
                  ),
                },
                {
                  title: "Redeploy",
                  detail:
                    "The redeploy is what applies the new hash. Owner 1's previous password and any session signed in with it stop working; owner 2 is not affected.",
                },
                {
                  title: "Sign in and choose a permanent password",
                  detail: (
                    <>
                      Sign in at{" "}
                      <Link href={LOGIN_PATH} className="font-semibold text-lavender-blue hover:underline">
                        the sign-in page
                      </Link>{" "}
                      with owner 1&apos;s email and the temporary password. You will be taken straight to{" "}
                      <EnvVar>/set-password</EnvVar> and cannot open the dashboard until you generate the permanent
                      password, replace <EnvVar>GRITGRID_OWNER_PASSWORD_HASH</EnvVar> with that hash, set{" "}
                      <EnvVar>GRITGRID_OWNER_MUST_CHANGE_PASSWORD</EnvVar> to <EnvVar>false</EnvVar>, and redeploy.
                    </>
                  ),
                },
              ]}
            />
          </div>

          <h3 className="mt-6 text-[13px] font-semibold text-ink">
            Owner 2 — second owner (optional, OWNER2 variables)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Owner 2 exists only when all three variables below are set. Owner 2 reuses{" "}
            <EnvVar>GRITGRID_SESSION_SECRET</EnvVar> — do not add a second secret.
          </p>
          <div className="mt-3">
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
                      and create a temporary password hash for owner 2 in your browser.
                    </>
                  ),
                },
                {
                  title: "Update owner 2's environment variables",
                  detail: (
                    <>
                      In Vercel → <strong className="text-ink">Project Settings → Environment Variables</strong>, set{" "}
                      <EnvVar>GRITGRID_OWNER2_PASSWORD_HASH</EnvVar> to the new hash and{" "}
                      <EnvVar>GRITGRID_OWNER2_MUST_CHANGE_PASSWORD</EnvVar> to <EnvVar>true</EnvVar>. Keep{" "}
                      <EnvVar>GRITGRID_OWNER2_EMAIL</EnvVar> as it is; it must stay different from{" "}
                      <EnvVar>GRITGRID_OWNER_EMAIL</EnvVar>, otherwise owner 2 is disabled.
                    </>
                  ),
                },
                {
                  title: "Redeploy",
                  detail:
                    "The redeploy is what applies the new hash. Owner 2's previous password and any session signed in with it stop working; owner 1's password and sessions are not affected.",
                },
                {
                  title: "Sign in and choose a permanent password",
                  detail: (
                    <>
                      Sign in at{" "}
                      <Link href={LOGIN_PATH} className="font-semibold text-lavender-blue hover:underline">
                        the sign-in page
                      </Link>{" "}
                      with <EnvVar>GRITGRID_OWNER2_EMAIL</EnvVar> and the temporary password. You will be taken to{" "}
                      <EnvVar>/set-password</EnvVar>, which lists the OWNER2 variables, until you replace{" "}
                      <EnvVar>GRITGRID_OWNER2_PASSWORD_HASH</EnvVar>, set{" "}
                      <EnvVar>GRITGRID_OWNER2_MUST_CHANGE_PASSWORD</EnvVar> to <EnvVar>false</EnvVar>, and redeploy.
                    </>
                  ),
                },
              ]}
            />
          </div>
        </section>

        <p className="mt-6 border-t border-line/80 pt-4 text-xs leading-relaxed text-faint">
          Rotating one owner&apos;s hash or must-change flag signs out only that owner — the other owner&apos;s sessions
          stay valid. Replacing <EnvVar>GRITGRID_SESSION_SECRET</EnvVar> signs out both owners on every device. Email-based
          reset will be added when the dashboard is connected to a mail provider and account backend. Until then,
          recovering through Vercel access is the intended, secure path.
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
