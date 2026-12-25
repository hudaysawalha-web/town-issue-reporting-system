# Town Issue Reporting System

A web tool for citizens, city clerks, and repair teams to report, confirm, sort, and fix everyday neighborhood issues.

## Rules
1. Read `STATUS.md` first before starting any task.
2. Keep one fact in one place; link to the source file instead of copying rules.
3. Write in Simple English; keep citizen-facing screens and messages in Arabic RTL (`specs/001-submit-or-confirm-neighborhood-issue.md`).
4. Use IDs (`R1`, `AC1`, `T001`, `ADR-001`) and name the `AC` in every test.
5. Never store secrets, passwords, keys, or real personal data; use invented test data.
6. Never build features or screens without an approved spec and matching tests.
7. Never close a report without an "after" photo and city clerk approval (`ADR-001`).
8. Never invent report IDs, queue counts, repair dates, or unverified facts; ask if missing.

## Where to find things
| Topic | File |
|---|---|
| Current progress & next tasks | `STATUS.md` |
| Problem, users, North Star & non-goals | `docs/PRODUCT.md` |
| Parts, logic, data & how to add features | `docs/ARCHITECTURE.md` |
| Decision: closure photo & clerk approval | `docs/decisions/ADR-001-closure-approval.md` |
| Decision: SMS phone verification & accounts | `docs/decisions/ADR-002-reporting-identity.md` |
| Decision: area duplicate check & confirmation | `docs/decisions/ADR-003-area-duplicate-confirmation.md` |
| Feature spec: submit or confirm a report | `specs/001-submit-or-confirm-neighborhood-issue.md` |
| Test plan for Spec 001 | `tests/tests-001.md` |
| Skill: draft citizen status replies | `.agents/skills/citizen-status-reply/SKILL.md` |
| Stranger Test, traps & review proof | `EVIDENCE.md` |

@STATUS.md