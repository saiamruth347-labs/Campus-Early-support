# Campus Early Support — Verification & Test Results

Team 113 · Recorded 14 December 2026

## Build, Lint, Type & Source Checks

| Check | Command | Result | Observed Output |
|---|---|---|---|
| Syntax-aware source check | `pnpm run check:source` | Passed | 35 files checked; zero comments and zero prohibited terms |
| TypeScript strict check | `pnpm run typecheck` | Passed | `tsc --noEmit` exited with code 0 |
| ESLint | `pnpm run lint` | Passed | `No ESLint warnings or errors` |
| Production build | `pnpm run build` | Passed | 14 static routes built (`/` through `/urgent`, `/staff`, `/privacy`, `/directory`, `/capsule-preview`, `/lms-consent`) |

## Domain Unit Tests (`tests/unit/domain.test.ts`)

Command: `pnpm run test:unit` — **17 passed, 0 failed**

| ID Coverage | Test Case | Status | Observed Result |
|---|---|---|---|
| A02, A03 | Rahul baseline 94%, onset Week 5, crossing Week 6, latest 69%, steps `[4, 17, 39]` | Passed | Exact match |
| A10, A11, A12 | Meera `Insufficient evidence`, Kavya & Arjun `No sustained change` | Passed | Exact match |
| A16 | Single extreme dip (Rohan verification fixture) never labelled `Sustained change` | Passed | `Possible change` after single dip |
| A16 | Missing post-baseline week gap resets running sum & accepts valid `0%` scheduled week | Passed | `limitedContinuity: true`, `gapWeeks: [6]`, `currentS: 2` |
| A16 | Recovery (2 consecutive weeks >= B - 3) archives episode and supports recurrence | Passed | Archives 1 episode, transitions `Recovering` -> `Sustained change` on recurrence |
| A04 | Skipped check-in item (`null`) never treated as stable | Passed | `isStableCheckIn` returns `false` |
| A04 | Adaptive 2-question short form after 2 complete stable weeks + override | Passed | Shortens when prior 2 weeks complete & stable; expands when requested |
| B3 | Per-item self-report trend from >= 4 earlier + 1 later week | Passed | Stress `low` -> `high` reports `increased` |
| A13, A05 | Ragging/harassment official route only; habit strictly private Counselling only | Passed | Zero desks for ragging; `["counselling"]` only for habit |
| B3 | Adaptive clarification margin gain calculation | Passed | Positive deterministic margin gain verified |
| A05, A06 | Deduplication via `submissionToken + deskId` | Passed | Second call creates 0 cases, skips 2 duplicates |
| A09 | Exact 48h reminder boundary (`47h 59m` refused, `48h 00m` allowed) | Passed | Enforced via injected clock timestamps |
| A17, B4 | Propose redirect decline vs approve, case ID preserved, habit transfer blocked | Passed | Habit transfer rejected; decline restores access; approve revokes old grant |
| B1, B4 | Habit isolation from non-counselling roles; independent grant revocation/expiry | Passed | Non-counselling staff sees 0 habit cases; expired/revoked grants fail |
| B4 | Services Manager suppression (`n < 5`) + complementary suppression | Passed | Small set suppressed; 12-student dataset suppresses small desks + complement |
| B5 | Duplicate LMS delivery deduplication & consent revocation rejection | Passed | Duplicates skipped; queued event rejected when consent revoked |
| B5 | Safe CSV import validation (formulas, sensitive columns, `attended <= scheduled`) | Passed | Rejects extra `diagnosis` column and `=SUM(1,2)` formula; `0` scheduled -> `no_scheduled_classes` |

## Playwright End-to-End Tests (`tests/e2e/flows.spec.ts`)

Command: `pnpm run test:e2e` (Desktop Chrome channel against `http://127.0.0.1:3015`) — **2 passed, 0 failed**

| Suite | Coverage | Status | Observed Result |
|---|---|---|---|
| Flow 1 (`A01-A09`) | Fresh start as Rahul, tour skip, LMS decline then allow, 94%/69%/W5/W6, table toggle, Week 7 check-in with `High` stress + `Skip` (`null`), Family responsibilities -> 2 independent cases (`CES-101`, `CES-102`), Desk staff isolation, accept + outcome, Student `Partly` -> `Reopened` with `CES-102` unchanged, second resolution `Yes` -> `Confirmed and closed`, exact `47h 59m` block and `48h 00m` allow | Passed | Zero console errors |
| Flow 2 (`A10-A15`, `B01-B05`) | Meera `Insufficient evidence`, Kavya direct Financial Aid request, Arjun Communication Lab & Career Mentor, Habit Counselling-only restriction, Urgent Help (`Call 112 directly.` + `Simulation only. Nobody was notified.`), Services Manager suppression + 12-student dataset toggle, `1280x720` laptop & `375x812` mobile zero horizontal overflow | Passed | Zero console errors |

## Remaining Simulated Boundaries & Unverified Items

- All integrations (`Campus LMS · Simulation`, `DemoWorkflowAdapter`, `On-call` handoffs, `Privacy Centre` erasure/export) operate purely on synthetic local `sessionStorage` state; no institutional SSO, real database, or live ServiceNow instance is connected.
- Stage C roadmap items in `ROADMAP.md` remain explicitly disabled/unimplemented until institutional review.
- Dedicated print dialog visual rendering (`window.print()`) and manual keyboard-only tab walkthrough across every secondary dialog were not separately automated beyond Playwright's role/accessibility queries and CSS `@media print` rules.
