import type { Metadata } from "next";
import { LogOut, ShieldAlert } from "lucide-react";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";
import { SetPasswordForm } from "@/components/auth/set-password-form";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { requirePasswordChangeSession } from "@/lib/auth/guards";
import { ownerEnvNames } from "@/lib/auth/owner";

export const metadata: Metadata = {
  title: "Set your password",
  description: "Replace your temporary GritGrid owner password before opening the dashboard.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function SetPasswordPage() {
  const { viewer, ownerSlot } = await requirePasswordChangeSession();
  const slot = ownerSlot ?? "owner1";
  const ownerLabel = slot === "owner2" ? "Owner 2 (second owner)" : "Owner 1";

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <section
        aria-labelledby="set-password-heading"
        className="glass-panel w-full max-w-2xl rounded-2xl border border-line/80 p-6 shadow-pop sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <GritGridLogo variant="full" size={36} subtitle="Owner sign-in" />
          <Badge tone="warn">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            Temporary password
          </Badge>
        </div>

        <h1 id="set-password-heading" className="mt-7 text-2xl font-semibold tracking-tight text-ink text-balance">
          Choose your permanent password
        </h1>

        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-xl border border-warn/25 bg-warn-soft/70 px-4 py-3.5"
        >
          <ShieldAlert className="mt-0.5 h-[18px] w-[18px] shrink-0 text-warn" aria-hidden="true" />
          <div className="min-w-0 text-xs leading-relaxed text-muted">
            <p className="text-[13px] font-semibold text-warn">
              You signed in with a temporary password
            </p>
            <p className="mt-1">
              Signed in as <span className="font-semibold text-ink">{viewer.email}</span> ({ownerLabel}). Until you
              replace the temporary password, only this page and sign-out are available — the dashboard and its data
              routes stay closed.
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted">
          Generate the hash for your new password below, then paste it into Vercel and redeploy. The dashboard has no
          database yet, so this page cannot save the password itself: the redeploy is what activates it, and the UI
          tells you exactly when that happens rather than pretending it is already stored.
        </p>

        <div className="mt-6">
          <SetPasswordForm envNames={ownerEnvNames(slot)} ownerLabel={ownerLabel} />
        </div>

        <div className="mt-7 border-t border-line/80 pt-4">
          <form method="post" action="/api/auth/logout" className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs leading-relaxed text-faint">
              This temporary session expires shortly. You can leave and sign in again with the temporary password.
            </p>
            <button type="submit" className={buttonClasses("ghost", "sm")}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
