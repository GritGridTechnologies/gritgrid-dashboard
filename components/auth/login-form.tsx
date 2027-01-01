"use client";

import { useId, useState } from "react";
import { ArrowRight, CircleAlert, Loader2 } from "lucide-react";
import { Field, Input } from "@/components/ui/form";
import { buttonClasses } from "@/components/ui/button";

type LoginResponse = {
  message?: string;
  mustChangePassword?: boolean;
  redirectTo?: string | null;
};

/**
 * Posts credentials only to the dashboard's own BFF route (/api/auth/login).
 * No token, secret or session state is ever kept in browser storage: the
 * server decides whether a session cookie is issued.
 */
export function LoginForm({ nextPath, signInReady }: { nextPath: string; signInReady: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const disabled = pending || !signInReady;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;

    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });
      const payload = (await res.json().catch(() => null)) as LoginResponse | null;

      if (!res.ok) {
        setError(payload?.message ?? "Sign-in could not be completed. Try again.");
        setPending(false);
        return;
      }

      window.location.assign(payload?.redirectTo ?? nextPath);
    } catch {
      setError("The sign-in service could not be reached. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field label="Email" htmlFor="login-email" required>
        <Input
          id="login-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Enter your email address"
          disabled={disabled}
          aria-describedby={error ? errorId : undefined}
        />
      </Field>

      <Field label="Password" htmlFor="login-password" required>
        <Input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Enter your password"
          disabled={disabled}
          aria-describedby={error ? errorId : undefined}
        />
      </Field>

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
        disabled={disabled}
        aria-busy={pending}
        className={buttonClasses("primary", "md", "w-full")}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {pending ? "Signing in…" : signInReady ? "Sign in" : "Sign-in disabled"}
        {pending || !signInReady ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
      </button>

      {!signInReady ? (
        <p className="text-xs leading-relaxed text-faint">
          Sign-in stays disabled until the server has valid owner credentials configured.
        </p>
      ) : null}
    </form>
  );
}
