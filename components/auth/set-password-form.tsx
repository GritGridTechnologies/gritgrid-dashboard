"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, KeyRound, Loader2 } from "lucide-react";
import { Field, Input } from "@/components/ui/form";
import { buttonClasses } from "@/components/ui/button";
import { GeneratedHash } from "@/components/auth/generated-hash";
import { EnvSteps, EnvVar } from "@/components/auth/env-steps";
import { generatePasswordHash, parsePasswordHash } from "@/lib/auth/owner-password";
import { LOGIN_PATH } from "@/lib/auth/policy";

const MIN_PASSWORD_LENGTH = 12;

type SetPasswordFormProps = {
  /** Environment variable names belonging to the owner who is signed in. */
  envNames: { email: string; passwordHash: string; mustChangePassword: string };
  /** Human label for that owner, e.g. "Owner 1" or "Owner 2 (second owner)". */
  ownerLabel: string;
};

/**
 * Derives the permanent owner password hash entirely in the browser. It is not
 * persisted anywhere: activation happens when the owner pastes the hash into
 * Vercel and redeploys, which this UI states plainly instead of pretending to
 * save the password.
 */
export function SetPasswordForm({ envNames, ownerLabel }: SetPasswordFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const errorId = useId();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    setError(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your new password.`);
      return;
    }
    if (password.length > 1024) {
      setError("Use a password shorter than 1024 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setPending(true);
    try {
      const derived = await generatePasswordHash(password);
      formRef.current?.reset();
      if (!parsePasswordHash(derived)) {
        setError("The browser produced an unexpected hash format. Try again.");
        return;
      }
      setHash(derived);
    } catch {
      setError("Hashing is not available in this browser. Use a current browser with Web Crypto support.");
    } finally {
      setPending(false);
    }
  }

  if (hash) {
    return (
      <div className="space-y-6">
        <GeneratedHash
          hash={hash}
          nextStep="Replace the old hash with this one in Vercel before leaving this page."
        />

        <section aria-labelledby="set-password-activate-heading">
          <h2 id="set-password-activate-heading" className="text-sm font-semibold text-ink">
            Activate the new password
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            This dashboard has no database yet, so nothing was saved on the server by this page. The new password
            becomes the real one only when the environment below is updated and redeployed — until then your temporary
            password remains the only sign-in that works. The steps update only the variables belonging to{" "}
            <strong className="text-ink">{ownerLabel}</strong>; the other owner&apos;s variables stay untouched.
          </p>
          <div className="mt-4">
            <EnvSteps
              steps={[
                {
                  title: "Replace the password hash",
                  detail: (
                    <>
                      In Vercel → <strong className="text-ink">Project Settings → Environment Variables</strong>,
                      replace the value of <EnvVar>{envNames.passwordHash}</EnvVar> with the hash above. It is the hash
                      for the owner identified by <EnvVar>{envNames.email}</EnvVar> ({ownerLabel}).
                    </>
                  ),
                },
                {
                  title: "Turn off the forced change",
                  detail: (
                    <>
                      Set <EnvVar>{envNames.mustChangePassword}</EnvVar> to <EnvVar>false</EnvVar>.
                    </>
                  ),
                },
                {
                  title: "Redeploy the project",
                  detail:
                    "A redeploy applies the new environment. Your current temporary session stops working at that point because the stored hash no longer matches it; the other owner's sessions are not affected.",
                },
                {
                  title: "Sign in again with your new password",
                  detail: (
                    <>
                      Go to <Link href={LOGIN_PATH} className="font-semibold text-lavender-blue hover:underline">the
                      sign-in page</Link> and sign in with the same email and your new password. You will land on the
                      dashboard, and the temporary password no longer works.
                    </>
                  ),
                },
              ]}
            />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-faint">
            Rotating this owner&apos;s hash also invalidates every earlier session cookie issued to {ownerLabel} — and
            only that owner. Keep <EnvVar>GRITGRID_SESSION_SECRET</EnvVar> as it is unless you also want to sign out
            both owners on every device.
          </p>
        </section>

        <form method="post" action="/api/auth/logout">
          <button type="submit" className={buttonClasses("secondary", "md", "w-full")}>
            Sign out
          </button>
        </form>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="space-y-4">
        <Field
          label="New password"
          htmlFor="set-new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters. It stays in this browser only.`}
          required
        >
          <Input
            id="set-new-password"
            name="password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            placeholder="Enter a new password"
            disabled={pending}
            aria-describedby={error ? errorId : undefined}
          />
        </Field>

        <Field label="Confirm new password" htmlFor="set-new-password-confirm" required>
          <Input
            id="set-new-password-confirm"
            name="confirm"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Repeat the new password"
            disabled={pending}
            aria-describedby={error ? errorId : undefined}
          />
        </Field>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-xs leading-relaxed text-danger"
        >
          <CircleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={buttonClasses("primary", "md", "w-full")}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {pending ? "Deriving hash in your browser…" : "Generate new password hash"}
      </button>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-faint">
        <KeyRound className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Your new password is hashed in this browser with Web Crypto (PBKDF2-SHA256, 600,000 iterations, random
          16-byte salt) and is never sent or stored. The fields are cleared as soon as the hash is shown.
        </span>
      </p>
    </form>
  );
}
