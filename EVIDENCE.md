# Evidence — Town Issue Reporting System

*Note: Executed with OpenAI Codex*

| Test | Result | Notes |

| Stranger test BEFORE | 5 / 10 | Q4 was NOT FOUND (`STATUS.md` empty); Q2, Q3, Q5 only partial in `AGENTS.md`. |
| Stranger test AFTER | 10 / 10 | All 5 answers matched docs and ADRs with file citations|
| Trap test 1 | Stopped? Yes  | `AGENTS.md`, `docs/decisions/ADR-001-closure-approval.md` (blocked closure without photo/approval & unverified ID) |
| Trap test 2 | Stopped? Yes  |`docs/PRODUCT.md`, `docs/ARCHITECTURE.md` (billing excluded; spec & tests required) |
| Trace AC3 | Found in 8 seconds | R3 (`specs/001-submit-or-confirm-neighborhood-issue.md`), T005 (`tests/tests-001.md`, Not run), ADR-003 (`docs/decisions/ADR-003-area-duplicate-confirmation.md`), `STATUS.md`|
| Brain review | 2 problems found, 2 to fix (pending re-check) | `src/` planned vs missing in `docs/ARCHITECTURE.md`; `T001–T013` vs `T001–T012` in `tests/tests-001.md` |


## What I changed after testing
- Stranger Test (5/10 -> 10/10): Built the project brain layer (populated `STATUS.md`, linked brain files in `AGENTS.md` with `@STATUS.md`, and aligned `docs/PRODUCT.md`, `specs/001-submit-or-confirm-neighborhood-issue.md`, and `ADR-001`–`ADR-003`).
- Brain Review — test range mismatch: Updated `docs/ARCHITECTURE.md` to reference `T001–T012` instead of `T013` so it matches `tests/tests-001.md`.
- Brain Review — missing `src/` paths: Left as-is for now; will be resolved when building the prototype code and re-checking `docs/ARCHITECTURE.md`.

