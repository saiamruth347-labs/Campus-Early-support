# Campus Early Support — Implementation Tasks

Team 113 · ServiceNow Virtual Co-Innovation Day, Track 2

## Stage A — Presentation Build

- [x] A1: Presenter controls, fictional profiles (Rahul, Meera, Kavya, Arjun), second verification dataset, role switcher, demo clock (`+48 hours`, `+47h 59m`, `+1m`, reset), persistent simulation disclaimer
- [x] A2: Home screen, skippable 3-step onboarding tour, primary/secondary actions, separate "Campus LMS · Simulation" consent screen, disconnect flow
- [x] A3: Pure attendance engine (`B`, `S = max(0, prevS + B - observed - 3)`, threshold 15, onset vs crossing, gap reset, single-dip guard, recovering state, "How was this calculated?", Recharts + accessible table toggle)
- [x] A4: Optional weekly check-in (5 plain questions, null for Skip, adaptive 2-question short form after 2 stable complete weeks with "Show all five", private history + delete, "Saved for you")
- [x] A5: Neutral clarification and practical support directory (9 options, ragging/harassment official guidance only, habit strictly private counselling only, no preselected options, no auto-buddy)
- [x] A6: Sharing preview ("Your options" card, per-recipient exact preview, background off by default, deduplicated multi-desk submission via `submissionToken + deskId`)
- [x] A7: Staff desk dashboard and closed-loop request lifecycle (`Submitted`, `In progress`, `Awaiting student feedback`, `Confirmed and closed`, `Reopened`, `Awaiting transfer approval`, version guard, 48h reminder cooldown)
- [x] A8: Safety (ever-present Urgent Help, Call 112 guidance, simulated isolated handoff) and Presenter replay shortcuts
- [x] A9: Stage A release gate verification and checkpoint

## Stage B — Extended Prototype

- [x] B1: Context Capsule & One Story, Every Desk (per-recipient/section unchecked grants, simulated expiring session link, access log, scoped print stylesheet)
- [x] B2: Privacy Centre (permissions, grants, scoped deletion, JSON export), searchable Resource Directory (`Asia/Kolkata` Open Now), Support Officer review queue
- [x] B3: Evidence panel ("Why am I seeing this?" facts/unknowns/alternatives, per-item self-report trends, evidence confidence labels, transparent adaptive clarification vs fixed question, trend since request)
- [x] B4: Role-based access projection (`Student`, `Instructor`, `Desk staff`, `Support officer`, `On-call`, `Services manager`, `Admin`), habit isolation, Services Manager suppressed insights (`n < 5` suppression + complementary suppression + larger synthetic dataset)
- [x] B5: Simulated integration layer (Demo / Student-submitted / disabled Institutional modes, delivery log, pause/resume, transient failure, retry with cursor & consent recheck, safe CSV import preview)

## Stage C — Post-Presentation Roadmap

- [x] Documented in `ROADMAP.md` (kept explicitly separate and disabled)
