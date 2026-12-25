# ADR-004 — Local Node.js Backend and Persistent Storage

Status: accepted · Date: 2026-12-25 · Owner: Project Owner

## Context
Browser `localStorage` clears data when browser storage is reset and cannot store uploaded image files or share state across sessions. We need persistent storage for multiple reports, confirmations, photos, and blocked rule logs while keeping local setup simple in VS Code.

## Decision
Add a lightweight local Node.js + Express backend (`server/`) with a local JSON/SQLite database file and local disk storage (`server/uploads/`) for uploaded photos. Run the frontend and backend together locally with one command (`npm run dev`), and exclude runtime database and upload files from Git via `.gitignore` so real user data stays out of the repository.

## Why
- Preserves real submitted reports, confirmations, and photos across browser reloads and sessions without fake pre-seeded UI records.
- Uses JavaScript across both frontend and backend, keeping setup and maintenance simple for a single developer in VS Code.
- Enforces validation, `SLA` sorting, `R4`/`R5` blocking logs, `R8` edit locks, and `ADR-001` closure checks on the server.

## Rejected options
- **Browser `localStorage` only:** Rejected because data is tied to one browser tab/profile and cannot persist real uploaded files cleanly.
- **External cloud database or paid SMS/storage service:** Rejected because it adds external accounts, API keys, cost, and setup overhead not needed for this stage.

## Consequences
- Running the demo requires starting both the local API server and Vite frontend (handled together by `npm run dev`).
- Runtime database and uploaded files must stay in `.gitignore` to protect privacy and satisfy the repository no-personal-data rule.