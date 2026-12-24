# Spec 001 — Submit or confirm a neighborhood issue

Status: approved · Owner: Huda Sawalha · Decisions: ADR-001, ADR-002, ADR-003

## North Star
A citizen submits a new everyday report or confirms an open report in their area, and receives a unique case ID plus a queue estimate—or is immediately told to call emergency services or visit the municipality office if outside scope.

## User stories
- As a citizen with a verified phone, I want to submit a new neighborhood issue with photos, area, category, and a 1–5 Discomfort Score so it enters suggested triage with a case ID and queue estimate.
- As a citizen, I want to see open reports with photos in my area so I can confirm an existing case ID instead of creating a duplicate.
- As a citizen, I want to edit or withdraw my report while it is still in suggested triage.
- As a citizen submitting an out-of-scope or life-safety issue, I want an immediate clear warning so I know whether to visit the municipality office or call emergency services.

## Rules
- R1 Allowed categories: Sanitation (full/damaged bins, delayed collection, bag buildup, small recurring waste), Electricity (unlit/damaged streetlight), General Maintenance (blocked storm drains, minor outdoor leaks, broken park bench, fallen street sign).
- R2 Required fields for a new report: verified phone number (`ADR-002`), area, category, 1–5 Discomfort Score, and 1–5 valid photos. Submitting 0 photos warns the user to add at least 1 photo; adding a 6th photo is blocked (`Maximum 5 photos allowed`); corrupt or non-image files are rejected with a photo validation error. Description is optional (short preset chips or free text, no length limit).
- R3 Entering an area shows open reports with photos in that area so the citizen can confirm an existing case ID instead of creating a duplicate (no new photo needed).
- R4 Non-emergency out-of-scope requests are blocked with a notice to visit the municipality office in person.
- R5 Life-safety hazards are blocked from the queue with a warning showing emergency numbers (police, ambulance, fire).
- R6 Valid submissions stay in suggested triage with a system-generated case ID and queue estimate until a city clerk approves dispatch; blocked items show the rule ID.
- R7 SLA windows from submission: High (`4–5`: street-level outage or blockage affecting movement) alert at 3h / review in 4h; Medium (`2–3`: clear nuisance or repeated confirmations) alert at 36h / review in 72h; Low (`1`: minor visual defect) alert at 5d / review in 7d.
- R8 A citizen can edit or withdraw a report while it is in suggested triage; once a city clerk approves dispatch, edit and delete are locked.

## Exact messages
- Missing photo (`R2`): `"Please add at least 1 photo before submitting."`
- Too many photos (`R2`): `"Maximum 5 photos allowed"`
- Invalid or corrupt photo (`R2`): `"Invalid photo file. Please upload a valid image."`
- Out-of-scope non-emergency (`R4`, `R6`): `"Blocked This request is outside online scope. Please visit the municipality office in person."`
- Life-safety hazard (`R5`, `R6`): `"Blocked : Life-safety hazard. Do not wait to call emergency services immediately (police, ambulance, fire)."`
- Valid submission / confirmation (`R3`, `R6`): `"Saved in suggested triage. Case ID: <CASE-ID>. Queue estimate: <ESTIMATE>."`

## Acceptance criteria
- AC1 Given a valid new report with 1 photo and a verified phone number, then it is saved in suggested triage with a case ID and queue estimate (R1, R2, R6, ADR-002).
- AC2 Given 0 photos on submit, then a warning asks for at least 1 photo; given a 6th photo, then it is blocked with a max-5 warning; given a corrupt or non-image file, then it is rejected with a photo validation error (R2).
- AC3 Given an area with open reports, then matching cases and photos appear and can be confirmed by case ID with no new photo (R3).
- AC4 Given a non-emergency out-of-scope request, then submission is blocked with a notice to visit the municipality office in person and rule ID R4 (R4, R6).
- AC5 Given a life-safety hazard, then submission is blocked with a warning showing police, ambulance, and fire numbers and rule ID R5 (R5, R6).
- AC6 Given a valid report with an empty description, then it is still accepted (R2).
- AC7 Given a report in suggested triage, then the citizen can edit or withdraw it; once clerk-approved, edit and delete are blocked (R8).
- AC8 Given a new report with Discomfort Score 5, then its SLA is set to alert at 3h and review in 4h (R7).

## Out of scope
- Editing or deleting a report after a city clerk approves dispatch (R8).
- Closing a report or verifying "after" photos (ADR-001).
- Automated dispatch without clerk approval.