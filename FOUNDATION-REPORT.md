# GritGrid Dashboard Foundation Report

Date: 31 December 2026. Target: https://dashboard.gritgrid.in

## A. GitHub
- Intended repository: https://github.com/GritGridTechnologies/gritgrid-dashboard (private)
- Status: BLOCKED. Org inspection found 9 repositories, no gritgrid-dashboard. Connector create_repository returned `403 Resource not accessible by integration`. Local foundation is prepared and build-verified; branch/commit SHA pending repository creation and push. Owner/browser action: create the private repo under GritGridTechnologies (or grant the Muse GitHub App org repository-creation access), then Buchiki pushes this tree to `main`.

## B. Vercel
- Connected team: 23wj5a0533's projects (Hobby). Existing linked projects preserved: gritgrid-website, gritgrid-workbench, darbar-cafe-qrc3, darbar-cafe, sandhyakitchen-agent, cafe-website.
- gritgrid-dashboard project: BLOCKED until GitHub repository exists (Git-linked creation requires the repo). No existing project changed.

## C. Domain
- dashboard.gritgrid.in: BLOCKED pending Vercel project (required DNS record is issued by Vercel when the domain is added) and GoDaddy DNS inspection in the owner's shared browser. No DNS record changed.

## D. Environment variables
- Prepared name (server-only): `GRITGRID_API_BASE_URL` in `.env.example`; value not configured in Vercel yet because project does not exist and the verified production backend base URL must be confirmed from Render by owner/parent browser inspection.
- Existing backend pattern (gritgrid-workbench `.env.example`): `GRITGRID_AI_API_URL`, `GRITGRID_AI_API_TOKEN`, `DATABASE_URL`, `GRITGRID_AI_APPROVER_TOKEN` (names only). Dashboard must reuse secure backend APIs; any token is server-only, entered by owner in Vercel, never committed or exposed to frontend. Meta/WhatsApp tokens must never reach the frontend.
- Missing: verified backend base URL, dashboard auth/session design (Gill assessment), owner-entered secrets if a principal token is required.

## E. Backend/API/database assessment
- Requested from Gill: https://github.com/GritGridTechnologies/gritgrid-ai/issues/34#issuecomment-8245042600
- Modules to assess: attendance; WhatsApp conversations/messages; website inquiries; projects/statuses; tasks/deadlines; Techie/agent orchestration; employee information; system health/integrations; approvals/audit logs.
- Known: gritgrid-ai backend has `/health` (used server-side by the foundation page only when `GRITGRID_API_BASE_URL` is set; otherwise page honestly shows "Not configured"). No production schema/API/WhatsApp change made.

## F. Gill / Astra
- Gill backend assessment requested (link above), pending reply.
- Astra frontend foundation review requested: https://github.com/GritGridTechnologies/gritgrid-ai/issues/70#issuecomment-8245044204 , pending reply.

## G. Vercel v0 readiness
- Repository: GritGridTechnologies/gritgrid-dashboard (pending creation)
- Vercel project: gritgrid-dashboard (pending repo)
- Framework: Next.js 15 App Router, TypeScript, Tailwind CSS v4, React 19. Local `npm run build` passes (routes `/` and `/_not-found`, First Load JS 101 kB).
- Next steps: create repo, push, create/link Vercel project, add domain + DNS record Vercel specifies, set env vars, verify deployment READY + HTTPS, then v0 generates full UI in a separate phase after GPT acceptance.

## H. Manual actions requiring owner
1. Create private `GritGridTechnologies/gritgrid-dashboard` in GitHub (connector lacks org repo-creation permission), or approve browser creation in the shared GitHub tab.
2. Confirm verified production backend base URL from Render; enter any secret token directly in Vercel.
3. Approve the single GoDaddy DNS record Vercel requires for dashboard.gritgrid.in.

## Completion checklist
1. GitHub repository: BLOCKED (403; local foundation ready)
2. Vercel project connected: BLOCKED (awaits repo)
3. dashboard.gritgrid.in configured/verified: BLOCKED (awaits Vercel project + DNS)
4. Environment variables securely prepared: PARTIAL (names/example ready; values pending owner/project)
5. Basic Next.js deployment working: PARTIAL (local build passes; Vercel deployment pending repo)
6. Existing backend/API integration assessed: PARTIAL (Gill requested; health pattern verified in code)
7. Foundation report completed: PARTIAL (this report local; commit pending repo)
