# Project Status — Town Issue Reporting System

Today's date: 2026-12-25

## Done
- Core docs & decisions: `AGENTS.md`, `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, and `ADR-001`–`ADR-004` (accepted).
- `specs/001-submit-or-confirm-neighborhood-issue.md` updated with four-part name, self-confirmation guard, status tracking, and responsive RTL (`R1`–`R8`, `AC1`–`AC10`).
- Local Express API + JSON/file persistence (`server/`) and Arabic RTL React/Vite prototype (`src/`).
- Automated checks `T001`–`T019` and production build passing for baseline flow.

## In progress
- Aligning UI, backend validation, and tests (`tests/tests-001.md`, `tests/triage.test.js`) with updated `Spec 001` rules (`R2`–`R8`).
- Final Stranger Test AFTER in `EVIDENCE.md`.

## Next (max 3)
1. Implement four-part name, self-confirmation block, citizen-only status view, and mobile responsive styling in code and tests.
2. Complete `EVIDENCE.md` with Stranger Test AFTER results.
3. Draft `specs/002-clerk-triage.md` for clerk dispatch and closure review.

## Blocked / waiting
- None (local API and simulated SMS OTP run offline).

## Open questions
- None currently.