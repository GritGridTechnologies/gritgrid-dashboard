import { can, type Capability, type Principal } from "@/lib/auth/permissions";

/**
 * Resolve the verified principal for the current request.
 *
 * No authentication provider is connected to this project yet, so this always
 * returns null. Every protected route must treat null as "deny". When an auth
 * provider is added, this is the single place to verify the session server-side
 * and map it to a Principal — never trust client-supplied roles.
 */
export async function getPrincipal(): Promise<Principal | null> {
  return null;
}

export interface AuthorizationResult {
  allowed: boolean;
  principal: Principal | null;
  code: "unauthenticated" | "forbidden" | "not_implemented" | "ok";
  message: string | null;
}

export async function authorize(
  capability: Capability,
  options: { apiBacked: boolean },
): Promise<AuthorizationResult> {
  const principal = await getPrincipal();
  if (!principal) {
    return {
      allowed: false,
      principal: null,
      code: "unauthenticated",
      message: "Sign-in required: no authenticated session. This action failed closed and nothing was changed.",
    };
  }
  if (!can(principal, capability)) {
    return {
      allowed: false,
      principal,
      code: "forbidden",
      message: "Your role does not permit this action.",
    };
  }
  if (!options.apiBacked) {
    return {
      allowed: false,
      principal,
      code: "not_implemented",
      message: "No write API is connected for this resource. Nothing was changed.",
    };
  }
  return { allowed: true, principal, code: "ok", message: null };
}
