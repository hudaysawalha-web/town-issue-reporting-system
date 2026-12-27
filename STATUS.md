# Project Status — Town Issue Reporting System

Today's date: 2026-12-27

## Done
- Approved Spec 001 (`R1`–`R8`, `AC1`–`AC10`) aligned with the implemented Arabic messages, report IDs, area confirmation guards, citizen status view, internal SLA, and closure requirements.
- Accepted ADR-001 through ADR-004 remain unchanged. ADR-005 remains proposed and is not active; Spec 001 and implementation do not apply 30-day verification caching.
- Local Express API and Arabic RTL React/Vite prototype aligned with Spec 001. Confirmation enforces selected area, open status with a before photo, self-confirmation blocking, and one normalized verified phone per report using persisted confirmations in `server/storage.js`. Area lookup is independent of stale phone verification; verified phone state is restored from `server/storage.js` after restart, and area results still mark reports this phone already confirmed.
- Test plan and suite cover `T001`–`T026`, with each test linked to one or more valid ACs.
- Verification on 2026-12-27: `npm test` passed 26/26; `npm run build` passed.

## In progress
- None.

## Next (max 3)
1. Draft `specs/002-clerk-triage.md` for clerk dispatch and closure review.

## Blocked / waiting
- None. OTP remains local simulation; ADR-005 caching is proposed, not active.

## Open questions
- None currently.
