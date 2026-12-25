# System Architecture — Town Issue Reporting System

Status: Prototype implemented · Owner: Project Owner · Scope: Spec 001, ADR-001, ADR-002, ADR-003

## Files

```text
index.html                         Arabic RTL entry document
src/main.jsx                       React mount point
src/App.jsx                        Arabic citizen and clerk demo flows
src/style.css                      Responsive Arabic RTL styling
src/services/triage.js             Pure verification, validation, triage and closure logic
src/store/storage.js               Seed loading, localStorage save and reset
src/data/seed-reports.json         Invented sample reports for وسط البلد and حيّ النخيل
tests/triage.test.js               Node test suite for T001–T014, linked to ACs and ADR guards
tests/tests-001.md                 Human-readable test plan with AC links and results
```

## Main logic

- Phone verification (`requestOtp`, `verifyPhone`, ADR-002) generates a fresh 6-digit one-time code per request in local simulation with expiry and single-use check (no SMS server). New submissions and confirmations require verified state.
- Area lookup (`findOpenByArea`, `confirmReport`, R3, ADR-003) returns open reports with before photos for the selected area. Confirming an existing case does not require or add a new photo.
- Intake (`submitReport`, R1–R6) validates category, verified phone, area, score, and 1–5 images. JPEG, PNG, and WebP signatures are checked. R4 and R5 blocks add internal rule logs and return the exact Arabic notices from Spec 001.
- Internal sorting (`computeSla`, R7) calculates internal alert and review windows (High 3h/4h, Medium 36h/72h, Low 5d/7d) to automatically rank and prioritize reports inside the system queue. These SLA windows operate strictly behind the scenes for triage ordering and are never displayed to citizens, city clerks, or field repair teams.
- Citizen edit and withdrawal (`editReport`, `withdrawReport`, `approveDispatch`, R8) are allowed in `Suggested Triage` and locked after clerk dispatch approval.
- Closure (`closeReport`, ADR-001) requires both an after photo and clerk approval before status can become `Closed`.

## Data and demo behavior

Reports, confirmations, and blocked logs are stored in browser `localStorage`; reset restores the checked-in invented fixture. Demo images are generated illustrations or browser-local previews, not personal data. The app is a local prototype and does not send SMS or persist data to a server.

## Commands

- Install: `npm install`
- Run demo: `npm run dev`
- Run automated checks: `npm test`
- Build production assets: `npm run build`

## Feature workflow

Check `docs/PRODUCT.md` and accepted ADRs, write an approved spec with numbered rules and acceptance criteria, add matching tests before implementation, update `STATUS.md`, then verify the code against the spec and this architecture.
