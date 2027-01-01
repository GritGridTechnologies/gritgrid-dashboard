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

The dashboard is a private workspace: **every** route except the login page, `/api/health` and static brand assets requires
a verified session. There is no preview/demo login and no client-side session state.

| Layer | File | What it does |
| --- | --- | --- |
| Edge gate | `proxy.ts` | Runs before any render. Anonymous requests to dashboard routes → `307 /login?next=<path>`; anonymous requests to `/api/*` → `401 {"error":"unauthenticated"}`. Signed-in visitors hitting `/login` are sent on to the safe `next` path. |
| Server guards | `lib/auth/guards.ts` | `requireDashboardSession()` in the dashboard layout, every dashboard page (first statement, before any data fetch) and the shell data loader — so the gate does not depend on the proxy alone. |
| Session verification | `lib/auth/session-core.ts` | One definition of "signed in": forwards the request cookies to `GRITGRID_API_BASE_URL` + `GET /auth/me` and accepts only a response with a verified identity and a known role. Anything else (no config, no cookie, 401/403, 404/405, network error, malformed body) is unauthenticated. |
| Login page | `app/login/page.tsx` | First screen for anonymous users, including deep links. Shows the gate status (not configured / temporarily unavailable / sign in), the sign-in form and a safe "check again" link. |
| Sign-in proxy (BFF) | `app/api/auth/login/route.ts` | Same-origin-checked `POST` endpoint. The browser only ever posts credentials to this route; the server is the only place a credential or token could be handled. **Fail-closed today:** see below. |
| Sign-out | `app/api/auth/logout/route.ts` | Same-origin-checked `POST`; clears every cookie on this origin (the cookie forwarded to `/auth/me`) and redirects to `/login`. |

**Current backend status (fail-closed).** The configured Render service `gritgrid-ai` is reachable (`GET /` and `GET /health`
answer `200`), but the documented session endpoint `GET /auth/me` returns `404`, and no sign-in endpoint is published in the
contract. Until the backend exposes it:

- the login page says **"Sign-in is not configured yet"** and keeps access closed;
- `POST /api/auth/login` answers `503 {"error":"not_configured"}` and **never** issues a session or cookie;
- there is no server-side sign-out call to make, so logout is local cookie removal (no token is stored on this server).

When the backend publishes the contract, only `lib/auth/session-core.ts` (verification, already wired to `GET /auth/me`) and
`app/api/auth/login/route.ts` (forward credentials, relay the session cookie as `httpOnly`, `Secure`, `SameSite` on this
origin) need to change — the gate, guards, pages and UI stay as they are.

### Backend contract (names only)

All paths are relative to `GRITGRID_API_BASE_URL`. See `lib/backend/endpoints.ts` (`ENDPOINTS`).

Auth-related endpoints used by the dashboard: `GET /auth/me` (documented, currently `404` on the deployed service).
No sign-in (`POST`) or sign-out endpoint is documented or assumed — see "Authentication & access gate".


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
