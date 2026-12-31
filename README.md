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

## Backend contract (names only)

All paths are relative to `GRITGRID_API_BASE_URL`. See `lib/backend/endpoints.ts` (`ENDPOINTS`).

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
  top-bar breadcrumb, preview-session profile button/menu (real signed-in users keep their avatar icon), Company
  profile card in Settings, loading row, not-found empty state and footer.
- `scripts/generate-brand-assets.mjs` (`npm run brand:assets`) regenerates everything from `logo-art.ts`:
  `public/brand/gritgrid-logo.svg` (transparent master), `gritgrid-logo-simple.svg`, `gritgrid-logo-tile.svg`,
  `public/brand/icons/icon-{16,32,48,64,96,128,192,256,384,512}.png`, `icon-maskable-{192,512}.png`,
  `apple-touch-icon-180.png`, `icon.svg`, `public/brand/og-image.png` (1200×630) and multi-size `public/favicon.ico`.
- Metadata: `app/layout.tsx` sets `icons` (icon/shortcut/apple), Open Graph + Twitter image, `manifest` and
  `theme-color` `#100D19`; `app/manifest.ts` serves `/manifest.webmanifest` (GritGrid / GritGrid Company Dashboard,
  dark-purple theme/background, `any` + `maskable` icons).

## Security model

- **Authentication** is resolved server-side from `GET /auth/me` using the incoming request cookies (`lib/auth/session.ts`). If the
  backend cannot verify a session, the workspace runs in a clearly labelled read-only preview state — no synthetic identities.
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
app/(dashboard)/…        Routes (all 15 navigation destinations + detail pages)
app/api/health/route.ts  Sanitised live health payload for System Health
components/layout/       App shell: collapsible dark-purple sidebar, mobile nav, top bar, command palette, notifications, profile
components/ui/           Tokens-based primitives (badge, card, button, form, overlay, table, states)
components/charts/       Recharts wrappers and progress bars
components/modules/      Feature views (activity, employees, attendance, WhatsApp, inquiries, projects, tasks, orchestration, …)
lib/backend/             Server-only fetch client, circuit breaker, endpoint map
lib/services/            Typed adapters: live backend or clearly-labelled preview fallback
lib/preview/             Isolated, deterministic preview datasets (safe to delete once endpoints exist)
lib/auth/                Session, capability model, server action guard
lib/actions/             Server actions with Zod validation, authorization and audit
lib/audit/               In-process audit buffer for sensitive attempts
```
