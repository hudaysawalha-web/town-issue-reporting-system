# Spec 001 — Submit or confirm a neighborhood issue

Status: draft · Owner: Huda Sawalha · Decisions: ADR-002, ADR-001 (closure out of scope)

## Goal
A citizen submits a new everyday report or confirms an open report in their area, and receives a unique case ID plus a queue estimate—or is immediately told to call emergency services or visit the municipality office if outside scope.

## Rules
- R1 Allowed categories: Sanitation (full/damaged bins, delayed collection, bag buildup, small recurring waste), Electricity (unlit/damaged streetlight), General Maintenance (blocked storm drains, minor outdoor leaks, broken park bench, fallen street sign).
- R2 Required fields for a new report: verified phone number (`ADR-002`), area, category, 1–5 Discomfort Score, and 1 to 5 photos. Submitting 0 photos shows a warning prompt to attach at least 1 photo; selecting more than 5 photos is blocked with a warning (`Maximum 5 photos allowed`). Description is optional: users may pick from short preset chips (or type freely) with no character limit.
- R3 Entering an area lists open reports in that area with photos so the citizen can select one to confirm by case ID instead of creating a duplicate (no new photo required).
- R4 Non-emergency out-of-scope requests are blocked with a notice asking the citizen to visit the municipality office in person.
- R5 Although this system only handles minor issues, if a citizen selects or describes a life-safety hazard, submission is blocked from the queue with a warning showing emergency numbers (police, ambulance, fire).
- R6 Valid submissions stay in suggested triage with a system-generated case ID and queue estimate until a city clerk approves dispatch; rejected or blocked items show the rule ID.
- R7 SLA review/alert windows (from initial submission): High (`4–5` = street-level service outage or blockage affecting daily movement) alert at 3h / review in 4h; Medium (`2–3` = clear nuisance or repeated confirmations) alert at 36h / review in 72h; Low (`1` = minor visual defect) alert at 5d / review in 7d.
- R8 A citizen may edit or withdraw their report only while it is still awaiting clerk review (`Suggested Triage`); once a city clerk approves dispatch, editing or deleting is locked.

## Acceptance criteria
- AC1 Given a valid new report with 1 photo and verified phone number, then it is accepted with a case ID and queue estimate (R1, R2, R6, ADR-002).
- AC2 Given 0 photos or an attempt to attach 6 photos on a new report, then submission pauses with a warning requiring 1–5 photos rather than rejecting the whole request (R2).
- AC3 Given an area with open reports, then matching cases and their photos appear for confirmation by case ID without a new photo (R3).
- AC4 Given an out-of-scope non-emergency request, then it is blocked with a notice to visit the municipality office in person (R4).
- AC5 Given a life-safety hazard, then it is blocked from the queue with a warning and police, ambulance, and fire numbers (R5).
- AC6 Given a valid report with an empty optional description, then it is still accepted (R2).
- AC7 Given a submitted report still in suggested triage (not yet approved by a clerk), then the citizen can edit or withdraw it; once clerk-approved, edit and delete actions are blocked (R8).

## Out of scope
- Editing or deleting a report after a city clerk approves dispatch (R8).
- Closing a report or verifying "after" photos (ADR-001).
- Automated dispatch without clerk approval.