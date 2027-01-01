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
npx tsc --noEmit   # types
npm run lint       # eslint (flat config, eslint-config-next)
npm run build      # production build
```

## Data integrity: live vs preview

Every module read goes through a typed server-only adapter in `lib/services/*`:

1. It calls the documented backend endpoint through `lib/backend/client.ts` (server-only, `GRITGRID_API_BASE_URL`).
2. Only a **valid 2xx response matching the expected schema** is returned as `source: "live"`.
3. Otherwise the module renders an isolated preview dataset from `lib/preview/*` and returns `source: "preview"` with the reason.
   The UI then shows a **"Preview data"** badge and notice naming the expected endpoint.

Current status:

| Area | Source | Notes |
| --- | --- | --- |
| System Health – backend API + database | **Live** | `GET /health` on the configured backend (`{ api, database, status }`) |
| Integrations | **Live (derived)** | Live health probe + presence of named server env vars (values never read into responses) |
| Overview, Company Activity, Employees, Attendance, WhatsApp, Inquiries, Projects, Tasks, Orchestration, AI Agents, Approvals, Audit Logs, Settings | **Preview** until the backend endpoints exist | Each falls back to clearly labelled sample data |

Additional truthfulness rules baked into the UI:

- System Health reports workflow queue, WhatsApp Cloud API, authentication, uptime and error rates as **Unknown / Not reported**
  rather than claiming healthy without evidence.
- AI agent **cost** is shown only when the backend reports it; otherwise it reads "Not reported".
- Attendance is **read-only** in the dashboard by design.

## Authentication & access gate

The dashboard is a private workspace: **every** route except the public sign-in pages (`/login`, `/owner-setup`,
`/forgot-password`), `/api/health`, the auth endpoints and static brand assets requires a verified session. There is no
preview/demo login and no client-side session state.

Sessions come from one of two sources, checked in this order:

1. **Interim owner sign-in** — owner 1 (original variables) plus an optional owner 2, each with their own email and
   PBKDF2 password hash kept in server-only environment variables. This is the only working sign-in until the
   gritgrid-ai backend ships its own auth. It is verified on this server, **not** by the backend.
2. **GritGrid identity backend** — cookies forwarded to `GRITGRID_API_BASE_URL` + `GET /auth/me`, accepted only with a
   verified identity and a known role. Kept wired for when the backend publishes its contract (currently `404`, see below).

| Layer | File | What it does |
| --- | --- | --- |
| Edge gate | `proxy.ts` | Runs before any render. Anonymous requests to dashboard routes → `307 /login?next=<path>`; anonymous requests to `/api/*` → `401 {"error":"unauthenticated"}`. Signed-in visitors hitting `/login` are sent on to the safe `next` path. A temporary-password session is confined to `/set-password` + sign-out (other pages → `/set-password`, other `/api/*` → `403 {"error":"password_change_required"}`). |
| Server guards | `lib/auth/guards.ts` | `requireDashboardSession()` in the dashboard layout, every dashboard page (first statement, before any data fetch) and the shell data loader; `authorize()` denies every mutation for a temporary-password session — so the gate does not depend on the proxy alone. |
| Session verification | `lib/auth/session-core.ts` | One definition of "signed in": owner session first (`lib/auth/owner.ts`), then backend `GET /auth/me`. Anything else (no config, no cookie, bad signature, expired, rotated hash, 401/403, 404/405, network error, malformed body) is unauthenticated. |
| Owner auth core | `lib/auth/owner.ts`, `lib/auth/owner-password.ts` | Env-config parsing for owner 1 + optional owner 2 (fail closed per owner, duplicate email rejects owner 2), PBKDF2-SHA256 verification in constant time, HMAC-signed session token naming the owner slot with a fingerprint of that owner's current hash + must-change flag, Web Crypto hash generator shared with the browser tools. No new dependencies. |
| Login page | `app/login/page.tsx` | Anonymous entry point. Shows the gate status (not configured / temporarily unavailable / sign in); disables the form when sign-in is not configured; links to Forgot password and Owner setup. Either owner signs in here with their own email + password. |
| Sign-in route (BFF) | `app/api/auth/login/route.ts` | Same-origin-checked `POST`. Verifies email + password on the server only against every configured owner, generic `401 "Invalid email or password."` for every mismatch, in-memory per-instance throttle + fixed failure delay, issues the httpOnly `Secure` `SameSite=Lax` cookie. Missing/malformed env → `503 not_configured`, never a fallback. |
| Sign-out | `app/api/auth/logout/route.ts` | Same-origin-checked `POST`; clears every cookie on this origin (owner session included) and redirects to `/login`. |
| Owner setup | `app/owner-setup/page.tsx` | Public page that grants nothing: browser-only WebCrypto generator for a temporary password hash, shown once with copy + the exact Vercel steps for owner 1 and for adding the optional owner 2. The temporary password never leaves the browser and is never stored. |
| Set password | `app/set-password/page.tsx` | Only reachable by a temporary-password session. New + confirm password (min 12 chars), browser-only hash, shown once + copy, activation steps for Vercel using the signed-in owner's variable names (owner 1 or OWNER2). Transparent that there is no database: updating that owner's password hash + must-change flag to `false` and redeploying is what activates it. |
| Forgot password | `app/forgot-password/page.tsx` | Explains that no reset email is sent to either owner (no mail provider / account DB yet), never claims one was, and walks through recovery via Vercel project access for owner 1 and owner 2. |

### Interim owner sign-in setup

Server-only environment variables (never `NEXT_PUBLIC_`, never committed; `/.env.example` holds empty placeholders only):

Owner 1 — original variables (required):

| Variable | Value |
| --- | --- |
| `GRITGRID_OWNER_EMAIL` | Owner 1's email address allowed to sign in. |
| `GRITGRID_OWNER_PASSWORD_HASH` | `pbkdf2-sha256$600000$<saltB64>$<hashB64>` — PBKDF2-HMAC-SHA256, 600,000 iterations, 16-byte random salt, 32-byte hash. Generated in the browser at `/owner-setup` or `/set-password`. |
| `GRITGRID_OWNER_MUST_CHANGE_PASSWORD` | `true` while a temporary password must be replaced (restricted session), `false` for the permanent password. |
| `GRITGRID_SESSION_SECRET` | Long random signing secret (at least 32 chars, e.g. `openssl rand -base64 48`). Shared by owner 1 and owner 2. |

Owner 2 — optional second owner (leave all three empty to run with owner 1 only):

| Variable | Value |
| --- | --- |
| `GRITGRID_OWNER2_EMAIL` | Owner 2's email address; must differ from `GRITGRID_OWNER_EMAIL` (a duplicate disables owner 2). |
| `GRITGRID_OWNER2_PASSWORD_HASH` | Same hash format, generated at `/owner-setup` or `/set-password`. |
| `GRITGRID_OWNER2_MUST_CHANGE_PASSWORD` | `true` while owner 2 must replace a temporary password, `false` for the permanent password. |

Owner 2 reuses `GRITGRID_SESSION_SECRET` — there is no separate OWNER2 secret. If the OWNER2 variables are partially set,
malformed, or use owner 1's email, owner 2 is disabled (fail closed) without exposing which variable is wrong, and owner
1 keeps working. A missing or malformed `GRITGRID_SESSION_SECRET` disables both owners. Either owner signs in at `/login`
with their own email + password and gets full owner access.

Owner 1 setup steps:

1. Open `/owner-setup` and generate a hash for a temporary password (copy the hash — shown once). The temporary password
   stays in your browser; keep it in your password manager until first sign-in.
2. In Vercel → Project Settings → Environment Variables: set all four variables for Production —
   `GRITGRID_OWNER_EMAIL`, `GRITGRID_OWNER_PASSWORD_HASH` (the copied hash), `GRITGRID_OWNER_MUST_CHANGE_PASSWORD=true`,
   `GRITGRID_SESSION_SECRET`. Treat the hash and secret as secrets.
3. Redeploy. Environment changes reach the app only after a redeploy.
4. Sign in at `/login` with the email + temporary password → you are redirected to `/set-password` (only that page and
   sign-out are reachable).
5. Generate the permanent password hash at `/set-password`; in Vercel replace `GRITGRID_OWNER_PASSWORD_HASH` with it and
   set `GRITGRID_OWNER_MUST_CHANGE_PASSWORD=false`; redeploy; sign in again with the new password. The temporary password
   and any earlier session cookie for owner 1 stop working.

Adding the second owner (optional):

1. Make sure owner 1 is set up and `GRITGRID_SESSION_SECRET` already exists — owner 2 reuses it, no new secret is needed.
2. Open `/owner-setup`, generate a temporary password hash for the second owner, and copy it.
3. In Vercel → Project Settings → Environment Variables, add three Production variables:
   `GRITGRID_OWNER2_EMAIL` (must differ from `GRITGRID_OWNER_EMAIL`), `GRITGRID_OWNER2_PASSWORD_HASH` (the copied hash)
   and `GRITGRID_OWNER2_MUST_CHANGE_PASSWORD=true`.
4. Redeploy — the redeploy is what activates owner 2. No reset email is sent to either owner.
5. Sign in at `/login` with owner 2's email + temporary password → redirected to `/set-password`, which shows the OWNER2
   variable names. Only that page and sign-out are reachable.
6. Generate owner 2's permanent password hash at `/set-password`; in Vercel replace `GRITGRID_OWNER2_PASSWORD_HASH` with
   it and set `GRITGRID_OWNER2_MUST_CHANGE_PASSWORD=false`; redeploy; sign in again. Owner 1's variables, password and
   sessions are untouched.

To remove owner 2 again, delete the three OWNER2 variables and redeploy; owner 1 keeps working.

Security properties:

- **Fail closed per owner** — owner 1 is disabled if any of its variables is missing or malformed (`503 not_configured`
  when no owner is usable); a partial, malformed or duplicate-email OWNER2 configuration disables only owner 2. There are
  no default, demo or shared credentials anywhere in the code, docs or `.env.example`.
- **Session cookie** — `gg_owner_session`, HMAC-SHA256 signed with `GRITGRID_SESSION_SECRET`, `httpOnly`, `Secure`,
  `SameSite=Lax`, `Path=/`, with expiry (15 min for a temporary-password session, 8 h otherwise). The signed token names
  the owner slot (owner 1 or owner 2) and embeds a fingerprint of that owner's current password hash + must-change flag,
  so rotating one owner's hash or flag invalidates only that owner's sessions; rotating `GRITGRID_SESSION_SECRET`
  invalidates every session for both owners. Tokens issued before owner 2 support (`gg1`) stay valid for owner 1 until
  they expire. Signing out clears all cookies on this origin.
- **No ambiguous matches** — emails are trimmed and lowercased consistently; a duplicate owner email disables owner 2 at
  config time, and the login route additionally requires exactly one matching owner.
- **Passwords/hashes are never logged**; verification uses constant-time comparison for every configured owner (a wrong
  email, the other owner's email and a wrong password cost the same work and return the same generic message) plus a
  small fixed delay. The in-memory throttle (5 failures / 10 min per client IP) is shared by both owners but best effort
  per server instance — no shared store is provisioned yet.
- **Limitations (by design, interim):** at most two env-configured owners, no database persistence, activation requires a
  Vercel env update + redeploy, and no email-based reset. The UI says so instead of faking persistence or sending mail.
  Sessions are verified by this server against env credentials — the GritGrid backend has not verified them.

### Backend contract (names only)

All paths are relative to `GRITGRID_API_BASE_URL`. See `lib/backend/endpoints.ts` (`ENDPOINTS`).

Auth-related endpoints used by the dashboard: `GET /auth/me` (documented, currently `404` on the deployed service).
No sign-in (`POST`) or sign-out endpoint is documented or assumed — while the backend stays at `404`, the interim owner
sign-in above is the only gate that can open; once the backend publishes its contract, sign-in can move to it and the
owner path can be retired.


| Endpoint | Method | Used by | Expected payload |
| --- | --- | --- | --- |
| `/health` | GET | Overview, System Health, Integrations | `{ api, database, status }` |
| `/auth/me` | GET | Session resolution (cookie forwarded) | `{ user: { id, name, email, role: "admin" \| "operations" \| "viewer", title? } }` |
| `/api/overview` | GET | Overview notice | dashboard aggregate |
| `/api/activity` | GET | Company Activity | `ActivityEvent[]` |
| `/api/employees` | GET / POST | Employees | `Employee[]` / create |
| `/api/employees/{id}` | PATCH | Employee edit | update fields |
| `/api/attendance` | GET | Attendance | `AttendanceRecord[]` |
| `/api/whatsapp/conversations` | GET | WhatsApp | `WaConversation[]` |
| `/api/whatsapp/messages` | GET / POST | WhatsApp log + **send** | `WaMessage[]` / `{ conversationId?, recipient, mode, templateName?, variables?, message? }` |
| `/api/whatsapp/templates` | GET | WhatsApp templates | `WaTemplate[]` |
| `/api/inquiries` | GET | Inquiries | `Inquiry[]` |
| `/api/inquiries/{id}` | PATCH | Inquiry triage | `{ status, assigneeId?, note? }` |
| `/api/projects` | GET | Projects | `Project[]` |
| `/api/tasks` | GET | Tasks | `Task[]` |
| `/api/tasks/{id}` | PATCH | Task edit | `{ status, priority, assigneeId?, dueDate }` |
| `/api/orchestration/runs` | GET | Orchestration | `WorkflowRun[]` |
| `/api/orchestration/runs/{id}/retry` | POST | Orchestration | retry run |
| `/api/orchestration/runs/{id}/cancel` | POST | Orchestration | cancel run |
| `/api/agents` | GET | AI Agents | `Agent[]` |
| `/api/approvals` | GET | Approvals | `Approval[]` |
| `/api/approvals/{id}/decision` | POST | Approvals | `{ decision: "approve" \| "reject", reason? }` |
| `/api/audit-logs` | GET | Audit Logs | `AuditLogEntry[]` |
| `/api/settings` | GET / PATCH | Settings | `CompanySettings` / `{ section, values }` |

## Environment variables

Dashboard (server-side only — never exposed to the browser):

- `GRITGRID_API_BASE_URL` — base URL of the GritGrid backend (required for live data).
- `GRITGRID_API_BEARER_TOKEN` — optional server-to-server bearer credential for the backend.
- `GRITGRID_OWNER_EMAIL`, `GRITGRID_OWNER_PASSWORD_HASH`, `GRITGRID_OWNER_MUST_CHANGE_PASSWORD`, `GRITGRID_SESSION_SECRET` —
  interim owner 1 sign-in (see "Interim owner sign-in setup").
- `GRITGRID_OWNER2_EMAIL`, `GRITGRID_OWNER2_PASSWORD_HASH`, `GRITGRID_OWNER2_MUST_CHANGE_PASSWORD` — optional second owner;
  reuses `GRITGRID_SESSION_SECRET`.
- `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL` — pre-existing development redirect helper (not used for app data).

Backend-side only (the dashboard never receives or stores these):

- WhatsApp Cloud API: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`
- Optional: `AI_GATEWAY_API_KEY` / `VERCEL_OIDC_TOKEN`, `RESEND_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

`/integrations` shows which of these names are present on the server without revealing any value.

## Brand assets & logo

The GritGrid globe-"G" mark is vectorised from the owner-supplied logo and defined once in `lib/brand/logo-art.ts`
(brand navy `#105C87` / orange `#E8621A`, unchanged on the dark-purple theme). One geometry source feeds both the
UI and every generated asset.

- `components/brand/gritgrid-logo.tsx` — single reusable `<GritGridLogo>`: `variant="mark"` (bare mark),
  `variant="tile"` (mark on the `#151020`/`#1C1729` tile with `#382C4D` border), `variant="full"` (tile + wordmark
  + optional subtitle). Uses inline SVG with `size`, `detail="full" | "simple"` (auto-simplified at ≤48px), and
  `label` for standalone accessible naming (decorative when adjacent text already names the brand).
- Used in: sidebar header (expanded = tile + wordmark, collapsed = tile), mobile drawer header, mobile top bar,
  top-bar breadcrumb, login card, Company profile card in Settings, loading row, not-found empty state and footer.
- `scripts/generate-brand-assets.mjs` (`npm run brand:assets`) regenerates everything from `logo-art.ts`:
  `public/brand/gritgrid-logo.svg` (transparent master), `gritgrid-logo-simple.svg`, `gritgrid-logo-tile.svg`,
  `public/brand/icons/icon-{16,32,48,64,96,128,192,256,384,512}.png`, `icon-maskable-{192,512}.png`,
  `apple-touch-icon-180.png`, `icon.svg`, `public/brand/og-image.png` (1200×630) and multi-size `public/favicon.ico`.
- Metadata: `app/layout.tsx` sets `icons` (icon/shortcut/apple), Open Graph + Twitter image, `manifest` and
  `theme-color` `#100D19`; `app/manifest.ts` serves `/manifest.webmanifest` (GritGrid / GritGrid Company Dashboard,
  dark-purple theme/background, `any` + `maskable` icons).

## Security model

- **Authentication** is resolved server-side from `GET /auth/me` using the incoming request cookies (`lib/auth/session.ts`).
  Unverified requests are redirected to `/login` (or `401` for `/api/*`) by `proxy.ts` and again by `requireDashboardSession()`
  in the layout, every page and the shell loader. No synthetic identities, no preview session, no bypass.
- **Session storage**: only cookies set server-side on this origin (httpOnly, Secure in production, SameSite) carry a session;
  nothing is kept in `localStorage`, `sessionStorage`, `NEXT_PUBLIC_*` variables or frontend code. Logout clears every cookie
  on this origin.
- **Sign-in is server-side only**: the form posts to `POST /api/auth/login` (same-origin checked), which fails closed with
  `503 not_configured` until the backend publishes a sign-in endpoint.
- **Return path sanitising** (`lib/auth/policy.ts`): `next` must be an internal dashboard path — absolute URLs,
  protocol-relative paths, backslashes, control characters, `/login` itself and `/api/*` all fall back to `/`.
- **Authorization**: every mutation (server actions in `lib/actions/*`) calls `authorize(capability)` first, which fails closed:
  session required, then the role capability (`admin`, `operations`, `viewer` — see `lib/auth/permissions.ts`).
  UI controls are also disabled with a visible reason when the capability is missing.
- **Validation**: every action re-validates input with Zod on the server; ids are constrained to `[A-Za-z0-9_-]`.
- **Sensitive operations** (WhatsApp sends, approvals, workflow retry/cancel, settings, employee changes, inquiry/task updates)
  require explicit confirmation where applicable and are written to the audit trail. Attempts that are blocked, denied or failed
  are recorded too (`lib/audit/store.ts`). While the backend audit endpoint is unavailable these entries are captured in server
  memory, labelled **"Session"** in Audit Logs, and are not durable storage.
- **Redaction**: credential-like metadata keys and token-shaped strings are redacted before reaching the browser
  (`lib/security/redact.ts`); phone numbers are masked in audit metadata.
- **WhatsApp**: no Meta token exists in frontend code or browser storage. Sending is a server action → backend
  `POST /api/whatsapp/messages`; recipient format, template choice, variables and explicit confirmation are validated in the
  browser and again on the server.
- **Security headers** (`next.config.ts`): `X-Content-Type-Options`, `Referrer-Policy`, HSTS, `X-Frame-Options: SAMEORIGIN`,
  `Permissions-Policy`, and a report-only CSP (`connect-src 'self'` — the browser only talks to this app).

## Project layout

```
app/(dashboard)/…        Routes (all 15 navigation destinations + detail pages) — session-gated
app/login/page.tsx       Sign-in screen (first screen for anonymous visitors)
app/api/auth/login/      BFF sign-in route (fail-closed until the backend contract exists)
app/api/auth/logout/     Sign-out route (clears origin cookies)
app/api/health/route.ts  Sanitised live health payload for System Health
proxy.ts                 Edge gate: dashboard routes → /login, /api/* → 401 when unauthenticated
components/layout/       App shell: collapsible dark-purple sidebar, mobile nav, top bar, command palette, notifications, profile
components/ui/           Tokens-based primitives (badge, card, button, form, overlay, table, states)
components/charts/       Recharts wrappers and progress bars
components/modules/      Feature views (activity, employees, attendance, WhatsApp, inquiries, projects, tasks, orchestration, …)
lib/backend/             Server-only fetch client, circuit breaker, endpoint map, env config
lib/services/            Typed adapters: live backend or clearly-labelled preview fallback
lib/preview/             Isolated, deterministic preview datasets (safe to delete once endpoints exist)
lib/auth/                Session verification, access policy, capability model, server action guard
lib/actions/             Server actions with Zod validation, authorization and audit
lib/audit/               In-process audit buffer for sensitive attempts
```
