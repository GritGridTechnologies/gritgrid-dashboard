import { z } from "zod";
import type { BackendResult } from "@/lib/backend/client";
import { actionError } from "@/lib/actions/errors";
import type { ActionResult } from "@/lib/actions/types";

export const idSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required")
  .max(64, "Identifier is too long")
  .regex(/^[A-Za-z0-9_-]+$/, "Identifier contains invalid characters");

export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email address");

export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-().]/g, ""))
  .refine((v) => /^\+?[1-9]\d{7,14}$/.test(v), "Enter a valid phone number in international format (e.g. +919820041122)");

export const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export function zodFieldErrors(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "form";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

export function validationError(error: z.ZodError): ActionResult<never> {
  return actionError("validation", "Please correct the highlighted fields and try again.", zodFieldErrors(error));
}

/**
 * Maps a failed backend mutation to a typed, user-safe action error.
 * "Not found" and "not configured" are surfaced as not_configured so the UI
 * can state clearly that the endpoint is not available yet.
 */
export function backendFailureResult(res: Extract<BackendResult<unknown>, { ok: false }>): ActionResult<never> {
  switch (res.error.code) {
    case "not_configured":
    case "not_found":
    case "not_implemented":
      return actionError(
        "not_configured",
        "This action requires a backend endpoint that is not available yet. Nothing was sent or changed.",
      );
    case "unauthorized":
      return actionError("unauthenticated", "The backend rejected the server credential for this action.");
    case "forbidden":
      return actionError("forbidden", "The backend denied this action for the current role.");
    case "bad_request":
      return actionError("validation", "The backend rejected the submitted values. Nothing was changed.");
    case "timeout":
      return actionError("backend_unavailable", "The backend did not respond in time. The action was not confirmed.");
    case "rate_limited":
      return actionError("backend_unavailable", "The backend rate limit was reached. Nothing was changed; try again shortly.");
    case "invalid_response":
      return actionError("backend_unavailable", "The backend returned an unexpected response. The action was not confirmed.");
    default:
      return actionError("backend_unavailable", "The backend could not be reached. The action was not confirmed.");
  }
}
