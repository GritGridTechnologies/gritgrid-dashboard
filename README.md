# GritGrid Company Dashboard

Premium enterprise operations dashboard for **GritGrid Technologies** (`dashboard.gritgrid.in`).
Next.js 16 App Router · TypeScript · Tailwind CSS v4 · Recharts. Premium dark-purple enterprise theme driven by shared design tokens in `app/globals.css`.

## Modules

Overview · Company Activity · Employees · Attendance (read-only) · WhatsApp · Inquiries · Projects · Tasks (table / board / calendar) ·
Orchestration · AI Agents · Integrations · System Health · Approvals · Audit Logs · Settings.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in server-side values
npm run dev                  # http://localhost:3000
```

Checks used in this repo:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint (flat config, eslint-config-next)
npm test            # vitest run (mocked backend, no secrets or network required)
npm run build       # production build
```

## Security model

### Authentication & session resolution (fail-closed)

- **Server-only session resolution** lives in `lib/auth/session.ts`. It reads the incoming request cookies and forwards them
  verbatim over the server-to-server call to `GET /auth/me` on the configured backend. No session is ever created, stored or
  decoded by the dashboard itself, and no synthetic/demo identities exist.
- The dashboard does **not** issue its own cookie. The backend is expected to set an `HttpOnly`, `Secure`, `SameSite=Lax|Strict`
  session cookie for the dashboard origin; the dashboard only forwards it on the server. The dashboard never writes tokens to
  browser storage.
- Session failures are typed: `no_session_cookie`, `auth_unavailable` (`/auth/me` 404/501/not configured), `invalid_session`
  (401/403 or malformed payload) and `backend_error`. Every one of them is treated as **not signed in**.
- Session expiry/refresh is intentionally **not invented**: no refresh endpoint exists on the backend today, so an expired or
  rejected session simply fails closed until the backend provides a refresh/sign-in contract.
- Top-bar profile UI shows the verified name/role only when `GET /auth/me` returned a valid identity; otherwise it reads
  **“Preview session / Not signed in”** with the real reason.

### RBAC capability model

Defined in `lib/auth/permissions.ts` (`ROLE_CAPABILITIES`, `CAPABILITY_LABELS`, `CAPABILITY_GROUPS`). Roles: `admin`,
`operations`, `viewer`. Unknown roles and unknown capabilities return `false` (fail-closed).

| Capability | admin | operations | viewer |
| --- | --- | --- | --- |
| `dashboard:view`, `notifications:view` | yes | yes | yes |
| `employees:view`, `attendance:view` | yes | yes | yes |
| `employees:manage` | yes | — | — |
| `inquiries:view` / `inquiries:manage` / `inquiries:assign` | yes | yes | view only |
| `projects:view` / `projects:manage` | yes | yes | view only |
| `tasks:view` / `tasks:manage` | yes | yes | view only |
| `orchestration:view` / `orchestration:manage` | yes | yes | view only |
| `agents:view` / `agents:manage` | yes | view only | view only |
| `whatsapp:view` / `whatsapp:send` / `whatsapp:templates:manage` | yes | yes | view only |
| `approvals:view` / `approvals:decide` | yes | yes | view only |
| `audit:view` | yes | yes | — |
| `integrations:view` / `integrations:manage` | yes | view only | view only |
| `system:health:view` | yes | yes | yes |
| `settings:manage` | yes | — | — |

Enforcement points:

- **Reads:** every module read goes through `lib/services/read.ts`. An authenticated user without the module read capability
  never reaches the backend and sees a **Locked** provenance state with clearly-labelled sample data. Live data is never
  returned to an unauthenticated caller.
- **Mutations:** every server action in `lib/actions/*` calls `authorize(capability)` (or `authorizeAll`) before validation,
  dispatch or revalidation. UI controls are disabled in addition, never instead.
- **Preview mode:** without a verified session, all module data is isolated preview data and every mutation/send/approval is
  blocked server-side.
- **CSRF / route protection:** `proxy.ts` blocks cross-site mutation requests (`Sec-Fetch-Site: cross-site`, or an `Origin`
  host that does not match `X-Forwarded-Host`/`Host`) and marks all dashboard responses `Cache-Control: private, no-store`.
  Next.js Server Actions also enforce their own origin checks. `lib/auth/redirect.ts` (`safeRedirectPath`) rejects
  protocol-relative, cross-origin, backslash and control-character redirect targets for any future `?next=` handling.

## Server-only backend integration architecture

```
Browser (RSC payloads / server actions only)
        │  same-origin requests; never talks to the backend directly
        ▼
proxy.ts (CSRF origin check, private no-store headers)
        ▼
Server Components / Server Actions / Route Handlers
        ▼
lib/services/read.ts  ── session + capability check ──►  lib/backend/client.ts  ──►  GRITGRID_API_BASE_URL
        │                                                        │
        ├─ lib/contracts/* (Zod runtime validation)              ├─ lib/backend/url.ts (base URL validation)
        └─ provenance result (live / not_connected / …)          ├─ lib/backend/policy.ts (per-endpoint cache/timeout/retry)
                                                                 └─ structured, redacted server logs
```

`lib/backend/client.ts` (`server-only`):

- **Base URL validation/normalisation** (`lib/backend/url.ts`): requires `https` (http only for localhost), rejects embedded
  credentials, query strings and fragments, trims trailing slashes.
- **Timeout:** every attempt uses an `AbortController` timer (`policyForPath(path).timeoutMs` or override).
- **Retries:** only idempotent **GET** requests are retried, bounded to 2 attempts with short backoff, and only for network
  errors, timeouts and 429/502/503/504. Mutations are never retried.
- **Correlation IDs:** each request generates/reuses a `requestId`, sends it as `x-request-id`, and returns it on the result.
  Mutations also send an `idempotency-key` derived from the action's correlation ID.
- **JSON guards:** 2xx responses must have a JSON content type, be non-empty (204 allowed), parse as JSON and stay under a
  2 MB bound; otherwise the failure code is `invalid_response`.
- **Normalised failures:** `{ code, status, message, retryable }` where code is one of `not_configured`, `not_found`,
  `not_implemented`, `unauthorized`, `forbidden`, `bad_request`, `conflict`, `rate_limited`, `unavailable`, `timeout`,
  `invalid_response`. Messages never include backend bodies, headers, cookies or tokens.
- **Availability breaker & probe:** GET 404/405/501 responses are remembered for 60 s to avoid hammering missing endpoints;
  `probeEndpointAvailability(path)` performs a fresh GET used as a precondition for irreversible actions (WhatsApp send).
- **Cache policy:** `lib/backend/policy.ts` defines a policy per endpoint. All dashboard endpoints are `no-store` and private;
  nothing authenticated or sensitive is ever placed in a shared cache.
- **Logging/redaction:** failures and mutations emit one structured JSON log line (requestId, method, endpoint, status, code,
  latency, attempts) with `redactString` applied. Bodies, cookies and credentials are never logged.
- **Query/pagination helpers:** `lib/backend/query.ts` (`normalizePagination` clamps page/pageSize, `buildSearchParams`,
  `withQuery`, `parseBoundedInt`) and `lib/contracts/common.ts` (`parseList` accepts raw arrays or `{ data|items|results|
  records|rows }` envelopes, `readEnvelopePagination`).

### Provenance model (truthful states)

Every module result is a `Sourced<T>` (`lib/services/types.ts`) carrying `state`, `source`, `endpoint`, `checkedAt`,
`status`, optional `requestId`, `reason`, `warning` and `isSample`:

| State | Meaning | UI |
| --- | --- | --- |
| `live` | Authenticated, permitted reader; 2xx response validated by Zod contract | **Live backend** badge |
| `not_connected` | Endpoint 404/405/501, base URL not configured, or `not_implemented` | **Not connected** + preview notice with endpoint + checked-at |
| `unauthenticated` | No verified session, or backend answered 401 (live data discarded) | **Sign-in required** + preview notice |
| `forbidden` | Role lacks the read capability, or backend answered 403 | **Locked** + preview notice |
| `not_found` | Specific record does not exist (helper available for detail reads) | **Not found** |
| `error` | 5xx/timeout/network/rate-limit/contract mismatch | **Backend error** + preview notice |
| `preview` | Local preview dataset shown without a backend explanation | **Preview data** |

- Only a 2xx response that passes the Zod contract (`lib/contracts/modules.ts`, `lib/contracts/common.ts`) is `live`.
  Malformed/partial arrays drop invalid records; if some remain, the module is live with a **Partial data** warning; if none
  remain, the state is `error` with preview fallback — pages never crash on unexpected backend shapes.
- Preview fallbacks live only in `lib/preview/*` and are always rendered with the **Preview data** notice naming the expected
  endpoint and the checked-at time. Overview aggregates each module's state in its Data provenance panel.
- Empty states, error boundaries with retry (`app/(dashboard)/error.tsx`), shared loading skeletons (`loading.tsx` +
  `components/ui/states.tsx`), and locked/forbidden notices use the existing dark-purple tokens/components.

## Verified backend status (probed server-side on 2026-12-31 IST)

Base URL is configured via `GRITGRID_API_BASE_URL` only; the value is never exposed to the browser. Probe results:

| Endpoint | Method | Used by | Verified status today | Notes |
| --- | --- | --- | --- | --- |
| `/health` | GET | System Health, Integrations, Overview | **LIVE — 200** `{ api, status, database }` | Real latency measured; healthy only with evidence |
| `/auth/me` | GET | Session resolution (cookies forwarded) | **404 — not connected** | Auth/RBAC stays fail-closed; top bar shows Preview session |
| `/api/overview` | GET | (not consumed; overview derived from module contracts) | **404 — not connected** | Kept for future aggregate endpoint; no fields invented |
| `/api/activity` | GET | Company Activity | **404 — not connected** | Preview dataset |
| `/api/employees` | GET, POST | Employees list / create | **404 — not connected** | Contract defined in `lib/contracts/modules.ts` |
| `/api/employees/{id}` | PATCH | Employee edit | **404 — not connected** | |
| `/api/attendance` | GET | Attendance (read-only) | **404 — not connected** | No write action by design |
| `/api/whatsapp/conversations` | GET | WhatsApp workspace, send gating | **404 — not connected** | Preview data; sending locked |
| `/api/whatsapp/messages` | GET, POST | Message log / send | **404 — not connected** | POST locked until GET verifies live |
| `/api/whatsapp/templates` | GET | WhatsApp templates | **404 — not connected** | |
| `/api/inquiries` | GET | Inquiries | **404 — not connected** | |
| `/api/inquiries/{id}` | PATCH | Inquiry triage/assign/notes | **404 — not connected** | |
| `/api/projects` | GET | Projects | **404 — not connected** | No project mutation action exists (contract missing) |
| `/api/tasks` | GET | Tasks | **404 — not connected** | |
| `/api/tasks/{id}` | PATCH | Task edit | **404 — not connected** | |
| `/api/orchestration/runs` | GET | Orchestration | **404 — not connected** | |
| `/api/orchestration/runs/{id}/retry` | POST | Orchestration retry | **404 — not connected** | |
| `/api/orchestration/runs/{id}/cancel` | POST | Orchestration cancel | **404 — not connected** | |
| `/api/agents` | GET | AI Agents | **404 — not connected** | No agent mutation action exists (contract missing) |
| `/api/approvals` | GET | Approvals, marketing-send approval check | **404 — not connected** | |
| `/api/approvals/{id}/decision` | POST | Approvals decide | **404 — not connected** | |
| `/api/audit-logs` | GET, POST | Audit Logs read + audit persistence | **404 — not connected** | Audit falls back to redacted structured logs, marked log-only |
| `/api/integrations` | GET | (derived locally from health/session/WhatsApp probe/env names) | **404 — not connected** | Integrations panel shows real derived signals only |
| `/api/settings` | GET, PATCH | Settings | **404 — not connected** | |
| `/api/notifications` | GET | Top-bar notifications (proposed contract) | **404 — not connected** | Falls back to attention items derived from module data |
| `/api/search?q=` | GET | `GET /api/search` route (proposed contract) | **404 — not connected** | Falls back to local workspace index, labelled preview |

Mutations are only dispatched to verified contracts (the action calls the documented path once the endpoint exists). While an
endpoint returns 404/501 the server action returns `not_configured` with a truthful message and the attempt is audited; the
UI keeps controls locked/disabled.

### Remaining backend work to go fully live

1. **Auth:** implement `GET /auth/me` returning `{ user: { id, email, name, role: "admin"|"operations"|"viewer", title? } }`
   with a verified session cookie (HttpOnly, Secure, SameSite). Add sign-in/sign-out and refresh only if the backend owns them;
   document them here once they exist.
2. **Module read endpoints:** the `/api/*` list above with response shapes matching `lib/contracts/modules.ts` (arrays or
   `{ items: [...] }` envelopes accepted).
3. **Module mutations:** POST/PATCH contracts listed above, plus project and agent management endpoints if those actions should
   exist. Each action already sends `x-request-id` and `idempotency-key`.
4. **WhatsApp Cloud API adapter:** verify `GET /api/whatsapp/conversations`, `/messages`, `/templates`; implement
   `POST /api/whatsapp/messages` accepting `{ conversationId?, recipient, mode: "template"|"reply", templateName?, variables?,
   message? }` and returning `{ messageId?, status?: "queued"|"sent"|"delivered"|"read"|"failed" }`. Report delivery/read only
   from Meta webhooks. Marketing templates additionally require an approved record from `GET /api/approvals` with
   `type: "whatsapp_send"`, `status: "approved"` and `ref` equal to the conversation id (or recipient for a new conversation).
5. **Audit store:** implement append-only `POST /api/audit-logs` (accepts `{ actorId, actorName, actorRole, action, module,
   entityType, entityId, result, detail, metadata, requestId, timestamp }`) and `GET /api/audit-logs` returning entries with
   `id, timestamp, actorName, actorRole, action, module, entityType?, entityId?, entity?, result, ip?, metadata`.
6. **Health evidence:** extend `/health` if queue/WhatsApp/auth health should be shown beyond “Unknown / Not reported”.

## WhatsApp send safety (enforced server-side)

`lib/actions/whatsapp.ts` → `lib/whatsapp/send.ts` + `lib/whatsapp/policy.ts`. Sending is locked until **all** hold:

1. Authenticated session and `whatsapp:send` capability (`authorize`).
2. The backend messages resource is verified live: `probeEndpointAvailability("/api/whatsapp/messages")` must return a 2xx GET.
3. Conversation data (and templates for template mode) come from **live** backend reads, never preview data.
4. Recipient is strict E.164 (`^\+[1-9]\d{7,14}$`).
5. Template mode: template exists in the live list, is `approved`, and variables match (count, non-empty, ≤300 chars).
   Reply mode: message ≤1024 chars, conversation exists and its `lastMessageAt` is inside the 24-hour session window.
6. Marketing templates require an approved `whatsapp_send` approval record (see above).
7. Explicit confirmation **and** recipient-consent checkboxes (`confirmed=true`, `consent=true`) plus a review dialog showing
   the exact recipient, template/message and rendered text.
8. Audit recording: an `attempted` event is written before dispatch, then `success`/`failed`/`blocked` with the backend result.
9. The UI reports only the status the backend actually returned; if no status is returned it says delivery is not yet reported.

Blocked and failed attempts are audited even when the user is unauthenticated or lacks permission. No Meta/WhatsApp tokens exist
in the frontend, browser storage, logs or Git.

## Audit foundation

- Typed model + `writeAudit` in `lib/audit/store.ts`: actor, role, action, module, entity type/id, result
  (`success|denied|failed|blocked|attempted`), detail, request/correlation ID, redacted metadata.
- Every write is emitted as a structured server log line (`scope: "gritgrid-audit"`) with redaction applied.
- When the backend audit endpoint is connected (`POST /api/audit-logs` verified available), entries are persisted there and
  marked **Backend audit**. If it is unavailable, the entry stays **Log only — not persisted** (bounded in-process buffer for
  display, cleared on restart) and Audit Logs shows an **Audit not connected** banner. No durable storage is faked.
- Sensitive actions covered: WhatsApp sends, approvals, employee/inquiry/task mutations, orchestration retry/cancel, settings
  changes, plus blocked attempt logging on auth/permission failures. Audit Logs reads real backend data when available,
  otherwise clearly-labelled preview data.
- Redaction: credential-like keys (`token`, `secret`, `password`, `api key`, `authorization`, `cookie`, …) and token-shaped
  strings are replaced with `[redacted]`; phones are masked; message bodies are never logged.

## Environment variables (names only)

Dashboard server-side only (never exposed to the browser, never prefixed `NEXT_PUBLIC_`):

- `GRITGRID_API_BASE_URL` — base URL of the GritGrid backend (required for live data).
- `GRITGRID_API_BEARER_TOKEN` — optional server-to-server bearer credential for the backend.
- `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL` — pre-existing development redirect helper (not used for app data).

Backend-side only (the dashboard never receives or stores these values; it only checks presence on its own server for the
Integrations panel): `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `AI_GATEWAY_API_KEY`,
`VERCEL_OIDC_TOKEN`, `RESEND_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. See `.env.example`.

## Security hardening summary

- Server-side Zod validation for every action and contract; IDs constrained to `[A-Za-z0-9_-]`, bounded pagination, enum
  filters, text lengths and JSON body sizes. React escapes all output (no `dangerouslySetInnerHTML`).
- Security headers in `next.config.ts`: `X-Content-Type-Options`, `Referrer-Policy`, HSTS, `X-Frame-Options: SAMEORIGIN`,
  `Permissions-Policy` and a report-only CSP with `connect-src 'self'` (the browser only talks to this app).
- No secret values in code, tests, fixtures or docs; tests mock the backend and require no credentials.

## Tests

`npm test` runs Vitest (`vitest.config.ts`, `tests/*.test.ts`) with a `server-only` stub and mocked `fetch`/modules:

- `backend-client.test.ts` — base URL validation, success, 404 breaker, 401/403/500/501/400/409 mapping, malformed JSON,
  wrong content type, timeout/abort, bounded GET retry vs no mutation retry, 204, availability probe.
- `contracts.test.ts` — list/envelope parsing, partial record dropping, lenient coercion, settings/session/template contracts.
- `read-module.test.ts` — live validation, 404 preview fallback, contract mismatch, partial-data warning, RBAC fail-closed,
  unauthenticated live-data suppression, 401/403/timeout mapping.
- `rbac-provenance.test.ts` — capability matrix, unknown role/capability fail-closed, safe redirects, provenance mapping.
- `whatsapp-policy.test.ts` — E.164, approved templates, variable policy, 24-hour session window, marketing approval rule.
- `whatsapp-send.test.ts` — locked without verified endpoint/live data, unapproved template, stale reply window, marketing
  approval gating, confirmation/consent schema, idempotency key, audit attempt+result, status truthfulness, failed status.
- `audit.test.ts` — redaction, anonymous actor, backend persistence, log-only fallback.

## Project layout

```
app/(dashboard)/…        Routes (all 15 navigation destinations + detail pages), loading/error/not-found boundaries
app/api/health/route.ts  Sanitised live health payload for System Health
app/api/search/route.ts  Server-side global search proxy (live backend or labelled preview workspace index)
proxy.ts                 CSRF origin hardening + private no-store response headers
components/layout/       App shell: collapsible dark-purple sidebar, mobile nav, top bar, command palette, notifications, profile
components/ui/           Tokens-based primitives (badge, card, button, form, overlay, table, states, provenance notice/badge)
components/charts/       Recharts wrappers and progress bars
components/modules/      Feature views (activity, employees, attendance, WhatsApp, inquiries, projects, tasks, orchestration, …)
lib/backend/             Server-only fetch client, URL validation, per-endpoint policy, query helpers, endpoint map
lib/contracts/           Zod runtime contracts and parse helpers
lib/services/            Typed adapters + provenance pipeline (live or clearly-labelled preview fallback)
lib/preview/             Isolated, deterministic preview datasets (safe to delete once endpoints exist)
lib/auth/                Session resolution, capability model, server action guards, safe redirect helper
lib/actions/             Server actions with Zod validation, authorization, correlation IDs and audit
lib/whatsapp/            Pure send policy + gated send service
lib/audit/               Typed audit events, backend persistence attempt, log-only fallback
lib/security/redact.ts   Redaction and phone/email masking
tests/                   Vitest suites (mocked backend, no secrets)
```
