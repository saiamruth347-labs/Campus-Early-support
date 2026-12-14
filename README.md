# Campus Early Support

**Choose the help you need.** · Team 113 · ServiceNow Virtual Co-Innovation Day, Track 2

## Overview

Campus Early Support is a calm, student-first university support portal prototype built around three questions:

1. **What changed compared with my own usual pattern?**
2. **What practical help can I choose, and who will see my information?**
3. **Did I actually receive the help I requested?**

All data, accounts, LMS feeds, desks, and workflow actions are **synthetic simulations** running locally in the browser session (`sessionStorage` with in-memory fallback). There are no outbound network requests, real institutional logins, paid APIs, or live ServiceNow connections.

## Workspace Note

- `Antigravity_Master_Prompt.md` was provided directly in the session prompt.
- `BuildPlan.md` and `CampusSupport.html` were not present in `C:\Users\saiam\Student Early` at inspection time; the application was built from scratch directly from the Master Prompt specification inside `campus-early-support/`.

## Prerequisites & Launch (Windows PowerShell)

- Node.js `v24.9.0` (or Node 20+)
- `pnpm` (`10.32.1`)
- Google Chrome or Microsoft Edge (for local Playwright verification)

```powershell
Set-Location "c:\Users\saiam\Student Early\campus-early-support"
pnpm install
pnpm run build
pnpm run start
```

Open **`http://127.0.0.1:3000`** in your browser.

For development mode:

```powershell
pnpm run dev
```

## Verification Commands

```powershell
pnpm run check:source
pnpm run typecheck
pnpm run lint
pnpm run test:unit
pnpm run test:e2e
```

## Presenter Reset & Backup Instructions

- Click **Presenter** in the top bar -> click **Reset demo** -> confirm. This clears only this application's `sessionStorage` key (`campus_early_support_demo_v1`) and returns to **Rahul** at **15 December 2026, 10:00 IST** with no LMS consent and no submitted requests.
- **Emergency backup**: If Node.js is slow or a port is occupied, run `pnpm run start -- --port 3005` or kill any existing Node listener on port `3000` before relaunching.

## Simulated vs Future Institutional Integration

| Area | Current Prototype | Future Stage C Integration |
|---|---|---|
| Attendance feed | `lmsAdapter.ts` synthetic fixtures & local CSV validator | Authorised LMS OAuth scopes + signed webhooks |
| Case workflow | `DemoWorkflowAdapter` in-memory/sessionStorage state machine | ServiceNow Case / custom table, Assignment group, Agent, SLA & Feedback records |
| Access control | Central `canAccess` & `projectCasesForRole` client projections | Server-side object & field ACLs with institutional SSO |
| Urgent help | Safety guidance (`Call 112 directly`) + isolated local log | Verified campus 24/7 security & safeguarding channels |

## Architecture Summary

- `src/domain/` — Pure deterministic logic: attendance baseline/CUSUM (`attendance.ts`), check-in privacy & adaptive shortening (`checkin.ts`), support routing & margin gain (`support.ts`), workflow state machine & 48h reminder cooldown (`workflow.ts`), central permissions & projections (`permissions.ts`), evidence breakdown (`evidence.ts`), suppressed operational metrics (`metrics.ts`), CSV validation (`integration.ts`).
- `src/fixtures/` — Primary & verification student profiles, service directory with `Asia/Kolkata` hours, and 12-student synthetic operations dataset.
- `src/adapters/` — Injected deterministic IST/UTC `Clock`, versioned `sessionStorage` store, `lmsAdapter`, and `DemoWorkflowAdapter`.
- `src/app/` & `src/components/` — Next.js App Router pages and accessible UI components.

## Troubleshooting

- **Port 3000 already in use**: Run `pnpm exec next start -p 3001` and open `http://127.0.0.1:3001`.
- **Stale browser session**: Open **Presenter** -> **Reset demo**, or clear `sessionStorage` in browser DevTools.
- **Playwright executable**: `playwright.config.ts` uses local Google Chrome (`channel: "chrome"`) so no separate Chromium download is required.
