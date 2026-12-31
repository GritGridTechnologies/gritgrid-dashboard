# GritGrid Dashboard

Next.js (App Router) + TypeScript + Tailwind CSS v4 foundation for https://dashboard.gritgrid.in — the GritGrid Company Console.

## Develop
```bash
npm install
cp .env.example .env.local
npm run dev
```
`GRITGRID_API_BASE_URL` is server-only; never expose backend or Meta/WhatsApp secrets to the frontend. See FOUNDATION-REPORT.md.

## Modules
The console shell (`app/(dashboard)/layout.tsx`, `components/shell/`) provides a responsive sidebar, topbar, command palette (⌘K / Ctrl+K) and skip link. Primary sections:

Overview · Company Activity · Employees · Attendance · WhatsApp · Inquiries · Projects · Tasks · Orchestration · AI Agents · Integrations · System Health · Approvals · Audit Logs · Settings

## Live data vs preview data
- **System Health** (and the Overview status strip) perform live server-side checks against `GRITGRID_API_BASE_URL` (`/health` and `/`) via `lib/api/backend.ts`. Slow, malformed, unauthorized and failed responses are normalized into typed results. Services without a telemetry API are reported as "Not instrumented" rather than filled with invented numbers.
- **All other modules** run on clearly labelled **Preview data** from `lib/data/preview.ts`. Every such screen/component shows a "Preview data" badge, callout or footnote. No preview record is presented as live company data and no contact details, secrets or customers are invented as real.

## Mutations and authorization
- No auth provider, write API or WhatsApp provider is connected yet. `lib/api/auth.ts` returns `null` for the principal (fail closed) and `lib/auth/permissions.ts` defines roles, capabilities and the shared `guardAction()` helper.
- State-changing controls are disabled with a visible lock reason, or routed through a guarded server endpoint that denies and audits the attempt:
  - `POST /api/whatsapp/send` — content-type/size checks → authenticated principal → `whatsapp.send` capability → Zod validation → provider. It always fails closed today (HTTP 401) and returns an audit reference; replies never fake success.
  - `GET /api/system/health` — live system snapshot used by the System Health refresh control.
  - `GET /api/health` — dashboard liveness.
- WhatsApp sending requires a recipient + exact-message preview, an explicit confirmation checkbox, and records every attempted send (session-only preview trail + structured server audit log line). Nothing is sent automatically.
- Credentials are never read, rendered or logged in the frontend; integration credentials belong in server-side environment configuration.

## Structure
```
app/(dashboard)/<module>/page.tsx   server pages (fetch live snapshot, pass preview data + principal)
components/shell/                   app shell, sidebar, topbar, command palette, session context
components/modules/                 per-module client views (filters, drawers, dialogs, states)
components/ui/                      primitives, overlays, data/filter controls, state panels
lib/api/                            server backend client, auth, audit logger
lib/auth/permissions.ts             roles, capabilities, fail-closed guard
lib/data/                           typed domain models, preview datasets, live system snapshot
app/api/                            route handlers (health, system snapshot, guarded WhatsApp send)
```
