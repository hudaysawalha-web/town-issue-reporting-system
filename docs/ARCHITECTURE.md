# System Architecture — Town Issue Reporting System

Status: draft · Owner: Huda Sawalha · Scope: Current documented specs and ADRs (`Spec 001`, `ADR-001`, `ADR-002`)

## Overview
A simple web application with a citizen reporting interface, a rule-based backend service, and storage for reports and photos. 

## System Parts
- **Citizen Web App:** Mobile-friendly form to verify phone via SMS (`ADR-002`), search open cases by area, confirm an existing case ID, submit a new report (1–5 photos, preset or free description), or edit/withdraw a report while in `Suggested Triage` (`Spec 001`).
- **Validation & Triage Service:** Checks allowed categories, required fields, and valid image files (`R1`–`R5`), generates unique case IDs, calculates queue estimates and SLA timers (`R6`–`R7`), and locks edits once a clerk approves dispatch (`R8`).
- **Data & Photo Store:** Stores report records, phone verification flags (`ADR-002`), confirmation links (`R3`), and before/after photo files (`ADR-001`).
- **SMS Gateway:** Sends one-time verification codes (`ADR-002`) and status updates.

## Core Data Entities
- **Report:** `case_id`, `phone_number`, `is_verified_account` (`ADR-002`), `area`, `category`, `discomfort_score` (1–5), `description`, `status` (`Suggested Triage`, `Clerk Approved`, `Closed`), `sla_alert_at`, `sla_review_by`, `created_at`.
- **ReportPhoto:** `photo_id`, `case_id`, `stage` (`before` or `after` per `ADR-001`), `file_url`.
- **Confirmation:** `confirmation_id`, `case_id`, `phone_number`, `created_at` (`R3`).

## Main Flows (Current Scope)
1. **Verify & Check Area:** Citizen confirms phone with a one-time SMS code (`ADR-002`), enters an area, and views matching open reports with photos (`R3`).
2. **Confirm Existing Case:** Citizen selects an open `case_id` to add a confirmation without uploading a new photo (`R3`).
3. **Submit New Report:** Service blocks life-safety hazards (`R5`) and non-emergency out-of-scope requests (`R4`), validates 1–5 real photos (`R2`), saves the report in `Suggested Triage`, and returns `case_id`, queue estimate, and SLA windows (`R6`, `R7`).
4. **Edit or Withdraw:** Citizen updates or withdraws a report only while status is `Suggested Triage` (`R8`).
5. **Closure Gate (Rule Ready):** Status cannot move to `Closed` unless an `after` photo exists and a city clerk approves it (`ADR-001`).

## How to Add a New Feature
1. Check `docs/PRODUCT.md` ("Not our goals") and existing `docs/decisions/ADR-*.md` so new work never breaks human clerk approval (`ADR-001`) or quick SMS reporting (`ADR-002`).
2. Write a new `specs/00X-<feature>.md` (for example, clerk triage review or field repair photo upload) with numbered rules and Yes/No acceptance criteria.
3. Add matching test cases in `tests/tests-00X.md` before building UI or logic.
4. Update `STATUS.md` when moving from spec to implementation.