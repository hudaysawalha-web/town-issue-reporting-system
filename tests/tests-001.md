# Tests 001 — Submit or confirm a neighborhood issue

Based on [Spec 001](../specs/001-submit-or-confirm-neighborhood-issue.md). “Actual” and “Pass/Fail” are left pending execution; expected results describe the required behavior, not observed outcomes.

| ID | AC | Exact input | Expected result | Actual | Pass/Fail |
|---|---|---|---|---|---|
| T001 | AC1 | New report; phone `+970599123456` (verified); area `North`; category `Sanitation`; discomfort `3`; photo `bin-north-01.jpg`; description `Overflowing bin` | Saved in suggested triage; system returns a unique case ID and queue estimate. | Not run | Pending |
| T002 | AC2 | New report with all required fields valid but **0 photos**; submit | Submission is not accepted; warning asks citizen to add at least 1 photo. | Not run | Pending |
| T003 | AC2 | New report with five valid photos; select `bin-06.jpg` as a sixth photo | Sixth photo is blocked; warning says `Maximum 5 photos allowed`. | Not run | Pending |
| T004 | AC3 | Area `North` contains open case `CASE-1042` with a photo; enter `North`, then confirm `CASE-1042` with phone `+970599123456` | Matching open case and its photo appear; confirmation links to `CASE-1042` without requiring a new photo or creating a duplicate report. | Not run | Pending |
| T005 | AC4 | Request `Build a new bridge`; submit as a non-emergency out-of-scope issue | Submission is blocked; notice says to visit the municipality office in person and identifies rule `R4`. | Not run | Pending |
| T006 | AC5 | Request `Live downed power line`; submit as a life-safety hazard | Submission is blocked; warning displays police, ambulance, and fire emergency numbers and identifies rule `R5`. | Not run | Pending |
| T007 | AC6 | New report; phone `+970599123456` (verified); area `South`; category `Electricity`; discomfort `1`; photo `lamp-south-01.jpg`; description ` ` (empty) | Report is accepted into suggested triage with a case ID and queue estimate. | Not run | Pending |
| T008 | AC7 | Open report `CASE-2011` in suggested triage; change description from `Small leak` to `Recurring minor leak`, save, then withdraw | Edit is saved and citizen can withdraw the report while it remains in suggested triage. | Not run | Pending |
| T009 | AC7 | Report `CASE-2012` is clerk-approved for dispatch; attempt to change description and delete it | Edit and delete are blocked after clerk approval. | Not run | Pending |
| T010 | AC8 | New report; phone `+970599123456` (verified); area `East`; category `Electricity`; discomfort `5`; photo `lamp-east-01.jpg` | Report enters suggested triage; SLA is alert at `3h` and review in `4h`. | Not run | Pending |
| T011 — nasty input | AC1 | New report with valid required fields, verified phone, one photo; description `💡🌧️ <script>alert('x')</script> \\ / ???` | Input is handled safely as description text; valid report is saved with a case ID and queue estimate, without executing markup or changing report fields. | Not run | Pending |
| T012 — nasty input | AC2 | New report with valid required fields but photo upload `broken-photo.jpg` containing invalid image data; submit | Invalid photo is rejected with a clear photo validation error; report is not accepted as a valid one-photo submission. | Not run | Pending |

