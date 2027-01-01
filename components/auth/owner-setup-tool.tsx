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

/**
 * Browser-only hash generator for the interim owner sign-in. The password is
 * only held in the form inputs while the hash is derived with Web Crypto; it
 * is never sent, persisted or logged, and the inputs are cleared afterwards.
 */
export function OwnerSetupTool() {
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
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for the temporary password.`);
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
        setPending(false);
        return;
      }
      setHash(derived);
    } catch {
      setError("Hashing is not available in this browser. Use a current browser with Web Crypto support.");
    } finally {
      setPending(false);
    }
  }

  function handleReset() {
    setHash(null);
    setError(null);
  }

  if (hash) {
    return (
      <div className="space-y-6">
        <GeneratedHash
          hash={hash}
          nextStep="Paste it into the Vercel variable below before leaving this page."
        />

        <section aria-labelledby="activate-heading">
          <h2 id="activate-heading" className="text-sm font-semibold text-ink">
            Activate owner 1 in Vercel
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Nothing is enabled until these server-only variables are saved and the project is redeployed. There is no
            database yet — the environment variables are the only place credentials live.
          </p>
          <div className="mt-4">
            <EnvSteps
              steps={[
                {
                  title: "Open the project's Environment Variables",
                  detail: (
                    <>
                      In Vercel, open this dashboard&apos;s project, then go to <strong className="text-ink">Project
                      Settings → Environment Variables</strong>.
                    </>
                  ),
                },
                {
                  title: "Set these four variables for Production",
                  detail: (
                    <ul className="mt-1 space-y-1.5">
                      <li>
                        <EnvVar>GRITGRID_OWNER_EMAIL</EnvVar> — the email address you will sign in with.
                      </li>
                      <li>
                        <EnvVar>GRITGRID_OWNER_PASSWORD_HASH</EnvVar> — paste the hash generated above.
                      </li>
                      <li>
                        <EnvVar>GRITGRID_OWNER_MUST_CHANGE_PASSWORD</EnvVar> — set to <EnvVar>true</EnvVar> so the first
                        sign-in has to replace this temporary password.
                      </li>
                      <li>
                        <EnvVar>GRITGRID_SESSION_SECRET</EnvVar> — a long random value (at least 32 characters) from
                        your password manager or <code className="font-mono text-[11px]">openssl rand -base64 48</code>.
                        It signs the session cookie.
                      </li>
                    </ul>
                  ),
                },
                {
                  title: "Save, then redeploy",
                  detail:
                    "Environment changes only reach a running deployment after a redeploy. Trigger one from the Deployments tab.",
                },
                {
                  title: "Sign in with the temporary password",
                  detail: (
                    <>
                      Open <Link href={LOGIN_PATH} className="font-semibold text-lavender-blue hover:underline">the
                      sign-in page</Link> with the email and temporary password you just typed. You will be sent to{" "}
                      <EnvVar>/set-password</EnvVar> to choose the permanent password.
                    </>
                  ),
                },
              ]}
            />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-faint">
            Keep the temporary password in your password manager until you have signed in, then discard it. Never
            prefix any of these variables with <EnvVar>NEXT_PUBLIC_</EnvVar>, and never commit the hash or secret.
          </p>
        </section>

        <section aria-labelledby="second-owner-heading">
          <h2 id="second-owner-heading" className="text-sm font-semibold text-ink">
            Add a second owner (optional)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Owner 1 keeps working exactly as it does now. A second owner has their own email, password hash and
            must-change flag, shares <EnvVar>GRITGRID_SESSION_SECRET</EnvVar>, and gets the same full dashboard access
            after signing in at <EnvVar>/login</EnvVar>. Leave the three OWNER2 variables unset to keep owner 1 only; if
            they are partially set, malformed, or use the same email as owner 1, owner 2 stays disabled (fail closed)
            while owner 1 keeps working.
          </p>
          <div className="mt-4">
            <EnvSteps
              steps={[
                {
                  title: "Generate a temporary hash for owner 2",
                  detail: (
                    <>
                      Type a temporary password for the second owner into the generator on this page and copy the hash
                      shown above (it is displayed once). The password itself never leaves your browser.
                    </>
                  ),
                },
                {
                  title: "Add these three variables for Production",
                  detail: (
                    <ul className="mt-1 space-y-1.5">
                      <li>
                        <EnvVar>GRITGRID_OWNER2_EMAIL</EnvVar> — the second owner&apos;s email address. It must differ
                        from <EnvVar>GRITGRID_OWNER_EMAIL</EnvVar>.
                      </li>
                      <li>
                        <EnvVar>GRITGRID_OWNER2_PASSWORD_HASH</EnvVar> — paste the hash generated above.
                      </li>
                      <li>
                        <EnvVar>GRITGRID_OWNER2_MUST_CHANGE_PASSWORD</EnvVar> — set to <EnvVar>true</EnvVar> so the first
                        sign-in has to replace this temporary password.
                      </li>
                    </ul>
                  ),
                },
                {
                  title: "Reuse the existing session secret",
                  detail: (
                    <>
                      Both owners share <EnvVar>GRITGRID_SESSION_SECRET</EnvVar> — do not create a second secret. Do not
                      change it either: replacing it would sign both owners out everywhere.
                    </>
                  ),
                },
                {
                  title: "Save, then redeploy",
                  detail:
                    "Environment changes only reach the running app after a redeploy — the redeploy is what activates owner 2. No reset email is sent to either owner.",
                },
                {
                  title: "Sign in as the second owner and set a password",
                  detail: (
                    <>
                      Open <Link href={LOGIN_PATH} className="font-semibold text-lavender-blue hover:underline">the
                      sign-in page</Link> with <EnvVar>GRITGRID_OWNER2_EMAIL</EnvVar> and the temporary password. You
                      will be sent to <EnvVar>/set-password</EnvVar>, which shows the OWNER2 variable names. Replace{" "}
                      <EnvVar>GRITGRID_OWNER2_PASSWORD_HASH</EnvVar> with the permanent hash it generates, set{" "}
                      <EnvVar>GRITGRID_OWNER2_MUST_CHANGE_PASSWORD</EnvVar> to <EnvVar>false</EnvVar>, redeploy, then
                      sign in again. Owner 1&apos;s variables, password and sessions stay untouched.
                    </>
                  ),
                },
              ]}
            />
          </div>
        </section>

        <button type="button" onClick={handleReset} className={buttonClasses("secondary", "md", "w-full")}>
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          Generate a different hash
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="space-y-4">
        <Field
          label="Temporary password"
          htmlFor="owner-temp-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters. It stays in this browser only.`}
          required
        >
          <Input
            id="owner-temp-password"
            name="password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            placeholder="Enter a temporary password"
            disabled={pending}
            aria-describedby={error ? errorId : undefined}
          />
        </Field>

        <Field label="Confirm temporary password" htmlFor="owner-temp-password-confirm" required>
          <Input
            id="owner-temp-password-confirm"
            name="confirm"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Repeat the temporary password"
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
        {pending ? "Deriving hash in your browser…" : "Generate password hash"}
      </button>

      <p className="text-xs leading-relaxed text-faint">
        The password never leaves this page — hashing happens with your browser&apos;s Web Crypto (PBKDF2-SHA256,
        600,000 iterations, random 16-byte salt). The fields are cleared as soon as the hash is shown.
      </p>
    </form>
  );
}
