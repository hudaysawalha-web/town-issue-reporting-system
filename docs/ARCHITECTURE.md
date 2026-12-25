# System Architecture — Town Issue Reporting System

Status: Prototype implemented · Owner: Project Owner · Scope: Spec 001, ADR-001, ADR-002, ADR-003, ADR-004

## Files

```
index.html                         Arabic RTL entry document
src/main.jsx                       React mount point
src/App.jsx                        3-step Arabic RTL citizen wizard, Navbar/Hero, and "بلاغاتي" modal
src/style.css                      Tailwind CSS and Arabic RTL styling
src/services/api.js                Frontend HTTP client calling `/api/*` endpoints
src/services/triage.js             Shared validation, triage, SLA, and closure rules
server/index.js                    Express HTTP server serving `/api/*` and uploaded images
server/store.js                    Local JSON/SQLite persistence for reports, OTPs, and blocked logs
server/data/                       Runtime database file (gitignored, starts empty)
server/uploads/                    Uploaded report photos on disk (gitignored)
src/data/seed-reports.json         Invented test fixtures for وسط البلد and حيّ النخيل (tests only)
tests/triage.test.js               Node test suite for T001–T014, linked to ACs and ADR guards
tests/tests-001.md                 Human-readable test plan with 
```

## Main logic

- Phone verification (POST /api/otp/request, POST /api/otp/verify, ADR-002) generates a fresh 6-digit one-time code per request in local simulation with expiry and single-use check (no external SMS provider). New submissions and confirmations require verified state.
- Area lookup (GET /api/reports?area=..., POST /api/reports/:id/confirm, R3, ADR-003) returns open reports with sequential IDs (REP-001, REP-002, ...) and before photos for the selected area. Confirming an existing report increments confirmations and boosts queue priority without requiring or adding a new photo.
- Intake (POST /api/reports, R1–R5) validates verified phone (`05` followed by 8 digits), four-part full name, area, category, required R1 issue preset (`issuePreset`), optional free-text details (`description`), 1–5 Discomfort Score, and 1–5 valid images (`JPEG`, `PNG`, `WebP`, `GIF` signatures checked). Automatic classification blocks out-of-scope and life-safety requests (`R4`), logs the rule ID internally (`R5`), and returns the exact Arabic notices from Spec 001.
  - Invalid or corrupt image definition (`R2`): a file with `0` bytes, a non-image MIME/type, mismatched or missing file signature (`JPEG`, `PNG`, `WebP`, `GIF`), or truncated/undecodable image data (such as text renamed to `.jpg`).
- Internal sorting (`computeSla`, R6) calculates internal alert and review windows (High 3h/4h, Medium 36h/72h, Low 5d/7d) to rank and prioritize reports inside the system queue. These SLA windows stay strictly internal and are never displayed in citizen, clerk, or field repair team interfaces. 
- Citizen edit and withdrawal (PATCH /api/reports/:id, DELETE /api/reports/:id, R8) are allowed while status is Suggested Triage (via the "بلاغاتي" modal) and locked once a city clerk approves dispatch.
- Closure (POST /api/reports/:id/close, ADR-001) requires both an uploaded after photo and clerk approval before status can become Closed.

## Data and demo behavior

Reports, confirmations, and blocked logs persist locally in server/data/db.json, and uploaded photos are stored in server/uploads/ (ADR-004). Both folders are git-ignored so real test inputs never enter version control.

The live application starts with an empty database (0 pre-seeded reports) so the user can enter and test real flows cleanly; src/data/seed-reports.json is used only by automated tests (tests/triage.test.js).

The system does not send real external SMS messages or connect to external cloud databases

## Commands

- Install: `npm install`
- Run demo: `npm run dev`
- Run automated checks: `npm test`
- Build production assets: `npm run build`

## Feature workflow

Check `docs/PRODUCT.md` and accepted ADRs, write an approved spec with numbered rules and acceptance criteria, add matching tests before implementation, update `STATUS.md`, then verify the code against the spec and this architecture.
