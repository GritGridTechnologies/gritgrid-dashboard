# GritGrid Dashboard Foundation Report

Date: 31 December 2026. Target: https://dashboard.gritgrid.in

## A. GitHub
- Repository: https://github.com/GritGridTechnologies/gritgrid-dashboard (private, existing GritGridTechnologies organization)
- Branch: `main`; foundation snapshot `49588b23ef0ab13bad287238170a34b53fed4f7e`
- Next.js App Router, TypeScript, Tailwind CSS v4. Upgraded Next.js 15.3.4 to 16.5.3 after Vercel rejected vulnerable version; local build passes. No secrets committed.

## B. Vercel
- Team 23wj5a0533's projects (Hobby), project `gritgrid-dashboard` (`prj_wf0e4N9BNenLrmcuAt92hqq92yxs`), framework Next.js.
- Git link BLOCKED: `409 repo_owned_by_org` — private organization repo requires Pro on Hobby. Existing projects preserved.
- Production deployment created via Vercel API from exact repo files. Git auto-deploy after Pro upgrade or owner-approved ownership/visibility change.

## C. Domain
- `dashboard.gritgrid.in` added to project; Vercel reports verified true. Also `gritgrid-dashboard.vercel.app`.
- GoDaddy CNAME `dashboard` -> `cname.vercel-dns.com` (TTL 1 hour) added, verified saved, preserving unrelated records. DNS propagation in progress; public HTTPS for `dashboard.gritgrid.in` not yet verified.

## D. Environment variables
- `GRITGRID_API_BASE_URL` set Production/Preview/Development to verified Render backend https://gritgrid-ai.onrender.com (service srv-damnfd9mirbc73ao7gt0), server-only in code, not secret.
- Future principal/auth secrets: owner enters directly in Vercel after Gill design. Meta/WhatsApp tokens never frontend.

## E. Backend assessment
- Gill requested: https://github.com/GritGridTechnologies/gritgrid-ai/issues/34#issuecomment-8245042600
- Modules: attendance, WhatsApp, inquiries, projects, tasks, Techie, employees, health, approvals/audit. Detailed assessment pending. Foundation checks backend `/health` server-side. No prod schema/API/WhatsApp change.

## F. Gill / Astra
- Gill pending above. Astra requested: https://github.com/GritGridTechnologies/gritgrid-ai/issues/70#issuecomment-8245044204 , pending.

## G. Vercel v0 readiness
- Repo GritGridTechnologies/gritgrid-dashboard main; Vercel project gritgrid-dashboard; Next.js root, auto build.
- v0: import/connect repo/project noting Hobby private-org Git limit, generate UI on branch/PR, server-only secrets, reuse backend APIs, GPT acceptance before full UI merge/deploy.

## H. Owner actions
1. Decide Vercel Pro vs API deployments vs ownership/visibility change (billing approval).
2. Wait for GoDaddy CNAME propagation, then verify public HTTPS for `dashboard.gritgrid.in`.
3. Enter future secrets directly in Vercel.

## Checklist
1. GitHub repo PASS
2. Vercel project PARTIAL (created, Git link Hobby-blocked)
3. Domain PARTIAL (added/verified in Vercel and aliased to READY deployment; GoDaddy CNAME `dashboard` -> `cname.vercel-dns.com`, TTL 1 hour, added and verified saved; propagation in progress, public HTTPS not yet verified)
4. Env PASS for verified backend URL
5. Deployment PASS (`dpl_EfvM3xVdPRfF7cPPbErgQccj3Vwq` READY, https://gritgrid-dashboard.vercel.app loads, backend Healthy)
6. Backend assessment PARTIAL (Gill pending)
7. Report PASS, v0-ready with Git-link blocker noted
