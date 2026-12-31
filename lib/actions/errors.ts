import type { ActionErrorCode, ActionResult } from "@/lib/actions/types";

/** Pure action-error constructor (no server imports) shared by actions and tests. */
export function actionError(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> {
  return { ok: false, code, message, fieldErrors };
}
