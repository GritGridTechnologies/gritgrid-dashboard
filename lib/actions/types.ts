export type ActionErrorCode =
  | "unauthenticated"
  | "forbidden"
  | "not_configured"
  | "validation"
  | "backend_unavailable"
  | "not_found";

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message: string }
  | { ok: false; code: ActionErrorCode; message: string; fieldErrors?: Record<string, string[]> };

export type ActionData = {
  auditId?: string;
  auditPersisted?: boolean;
  messageId?: string;
  deliveryStatus?: string;
};

/** State shape consumed by React `useActionState` in client forms. */
export type FormState = ActionResult<ActionData> | null;
