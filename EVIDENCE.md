# Evidence — Town Issue Reporting System

*Verification run: 2026-12-27*

| Check | Result | Evidence |
|---|---|---|
| AC coverage | Pass | `tests/triage.test.js` and `tests/tests-001.md`; cases `T001`–`T024` link to AC1–AC10. |
| Confirmation trace | Pass | R3, T005, T023, T024, `server/index.js`, `src/services/triage.js`, and ADR-003. Checks selected area, open status, before photo, self-confirmation, and repeat confirmation. |
| ADR-005 status | Reconciled | `docs/decisions/ADR-005-phone-verification-caching.md` remains proposed; Spec 001 and architecture identify it as inactive. |
| Runtime privacy | Pass | `.gitignore` ignores `server/data/*.json` and `server/uploads/*`; verified with `git check-ignore`. |
| Automated tests | Pass | `npm test`: 24 tests, 24 passed, 0 failed. |
| Production build | Pass | `npm run build`: Vite production build completed; 18 modules transformed. |

## Mismatches found and fixed

- Spec 001 cited proposed ADR-005 as an approved decision. The spec now cites accepted ADR-001–ADR-003 and states ADR-005 is inactive.
- The spec and test plan used `REP-` IDs while the server created `CASE-` IDs. Server, test fixtures, UI, and tests now use sequential `REP-` IDs.
- Confirmation did not enforce selected area or prevent repeat confirmation. The API now passes the selected area and the persisted confirmation log prevents a citizen confirming the same report twice. Reports without a before photo are not confirmable.
- Life-safety request handling logged `R5`, which Spec 001 assigns to status tracking. Intake and edit paths now log the safety block as `R4`.
- The persistent R4 Arabic warning was missing from the reporting wizard. It is now displayed with the exact phone numbers and municipality instruction from Spec 001.
- Test-plan AC links were shifted and the plan had a pending T015 row. The test plan now matches `T001`–`T024`; every AC has at least one linked test.
- Architecture referred to nonexistent `server/store.js` and overstated image validation. It now names `server/storage.js` and describes byte-signature checks actually performed.
- Product glossary repeated definitions and referenced a citizen queue estimate. It now links core terms to Spec 001 and accepted ADRs.

Accepted ADR-001 through ADR-004 were not edited by this review. A working-tree change to ADR-003 was already present when the task began and was preserved.

## Command results

`npm test` completed with 24 tests, 24 passed, and 0 failed. The Express integration test used a loopback listener on `127.0.0.1`; the sandbox initially blocked it, then the authorized local test run passed.

`npm run build` completed successfully with Vite 8.4.6, 18 modules transformed, and production files written to `dist/`.
