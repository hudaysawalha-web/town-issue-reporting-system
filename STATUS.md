# Project Status — Town Issue Reporting System

Today's date: 2026-12-25

## Done
- `AGENTS.md` (index and workflow rules)
- `docs/PRODUCT.md` (product overview)
- `docs/decisions/ADR-001-closure-approval.md` (accepted)
- `docs/decisions/ADR-002-reporting-identity.md` (accepted)
- `docs/decisions/ADR-003-area-duplicate-confirmation.md` and `ADR-004-local-backend-persistence.md` (accepted)
- `specs/001-submit-or-confirm-neighborhood-issue.md` (approved)
- `tests/tests-001.md` (T001–T014)
- Spec 001 Arabic RTL React/Vite demo with 3-step phone verification, area duplicate confirmation, report submission, citizen edits/withdrawal, and clerk approval lock
- Express API and local JSON persistence in `server/`; runtime starts with no reports, and uploaded images are stored under `server/uploads/`
- OTP request/verification, sequential report IDs, photo validation, R4/R5 blocks and internal logs, queue ranking, R8 edit/withdraw checks, and ADR-001 closure guard
- `src/data/seed-reports.json` is used by automated tests only
- Vite proxies `/api` and `/uploads`; `npm run dev` starts frontend and backend together
- Automated checks T001–T018 pass, including an Express API persistence and closure integration test
- Production build succeeds

## In progress
- Final Stranger Test AFTER in `EVIDENCE.md`.

## Next (max 3)
1. Complete `EVIDENCE.md` with Stranger Test AFTER results.
2. Draft `specs/002-clerk-triage.md` for clerk dispatch and closure review.
3. Review the prototype in a browser and refine from feedback.

## Blocked / waiting
- None. The API is local-only and simulated SMS displays its generated code in the demo banner.

## Demo commands
- Start local demo: `npm run dev`
- Start backend only: `npm run server`
- Run automated checks: `npm test`
- Build production assets: `npm run build`

## Open questions
- None currently.
