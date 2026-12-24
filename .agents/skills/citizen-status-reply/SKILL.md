---
name: citizen-status-reply
description: Draft a clear, accurate reply or SMS update to a citizen asking about their report status, queue estimate, edit/withdraw rights, or why a submission was blocked. Use whenever the user asks to write a response or status message for a citizen.
---

# Citizen Status Reply

## Steps
1. Read `docs/PRODUCT.md`, `docs/decisions/ADR-001-closure-approval.md`, and `specs/001-submit-or-confirm-neighborhood-issue.md` before writing anything.
2. Check the case details given in the request (`case_id`, status, queue estimate, or blocked rule ID).
3. Write the reply using only documented rules:
   - **Suggested Triage (`R6`, `R8`):** Share the `case_id` and queue estimate (if provided), explain that a city clerk is reviewing dispatch, and note that the citizen can still edit or withdraw the report before clerk approval.
   - **Clerk Approved (`ADR-001`, `R8`):** Explain that dispatch is approved, editing/deleting is now locked, and the report will close only after an "after" photo is uploaded and approved by a city clerk.
   - **Closed (`ADR-001`):** Confirm the issue is closed with a verified "after" photo approved by a city clerk.
   - **Blocked — Out of Scope (`R4`):** Explain that the request is outside system scope and ask the citizen to visit the municipality office in person.
   - **Blocked — Life-Safety Hazard (`R5`):** Advise calling emergency services immediately and include police, ambulance, and fire numbers.
4. Keep the tone polite, direct, and easy to read in Simple English (or Arabic if requested).
5. **Never invent facts:** Never guess a `case_id`, queue count, repair date, or emergency phone number if not provided in the prompt or brain files; ask for the missing detail instead.