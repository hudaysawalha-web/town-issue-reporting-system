---
name: citizen-status-reply
description: Draft a clear, accurate reply or SMS update to a citizen asking about their report status, queue estimate, edit/withdraw rights, or why a submission was blocked. Use whenever the user asks to write a response, reply, or status update for a citizen.
---

# Citizen Status Reply

## Steps
1. Read `docs/PRODUCT.md`, `docs/decisions/ADR-001-closure-approval.md`, and `specs/001-submit-or-confirm-neighborhood-issue.md` before writing anything.
2. Check the case details provided in the request (`case_id`, current status, queue estimate, or blocked rule ID).
3. Draft the reply using only documented rules:
   - Suggested Triage (`R6`, `R8`): Share the `case_id` and queue estimate (if provided), explain that a city clerk is reviewing dispatch, and note that editing or withdrawing is still allowed before clerk approval.
   - Clerk Approved (`ADR-001`, `R8`): State that dispatch is approved, editing and deleting are locked, and closure requires a verified "after" photo approved by a city clerk.
   - Closed (`ADR-001`): Confirm the report is closed with a verified "after" photo approved by a city clerk.
   - Blocked — Out of Scope (`R4`): State that the request is outside online scope and direct the citizen to visit the municipality office in person.
   - Blocked — Life-Safety Hazard (`R5`): Direct the citizen to call emergency services immediately (police, ambulance, fire) and avoid waiting in the queue.
4. Keep the tone polite, direct, and easy to read in Arabic (RTL, matching citizen-facing `R9` defaults). Do not expose internal rule IDs (`R1`–`R9`) in citizen-facing messages.
5. Never invent facts: Never guess a `case_id`, queue count, repair date, or emergency phone number if not given in the prompt or brain files; ask for the missing detail instead.