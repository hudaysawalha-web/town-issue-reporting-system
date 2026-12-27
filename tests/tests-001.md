# Spec 001 Test Plan and Results

The automated cases live in [`triage.test.js`](triage.test.js). Each test name includes the acceptance criterion it checks. Tests use invented citizen data and temporary directories for API persistence.

| ID | AC | Coverage | Expected result | Result |
|---|---|---|---|---|
| T001 | AC1 | Submit one valid report to empty state. | Sequential `REP-001`, suggested triage, one photo. | Pass (24 tests, 2026-12-27) |
| T002 | AC2 | Nasty input: empty photo list. | Exact missing-photo Arabic message. | Pass (24 tests, 2026-12-27) |
| T003 | AC2 | Nasty input: six photos. | Exact maximum-photo Arabic message. | Pass (24 tests, 2026-12-27) |
| T004 | AC2 | Nasty input: text bytes named as a JPEG. | Exact invalid-photo Arabic message. | Pass (24 tests, 2026-12-27) |
| T005 | AC3 | Confirm another citizen's open report without new photo, then repeat. | First confirmation increments count; repeat is blocked with no second increment. | Pass (24 tests, 2026-12-27) |
| T006 | AC4 | Out-of-scope report request. | Request blocked, Request blocked with `R4`, exact municipality notice returned. | Pass (24 tests, 2026-12-27) |
| T007 | AC4 | Life-safety request. | Request blocked with `R4`, exact emergency notice returned. | Pass (24 tests, 2026-12-27) |
| T008 | AC6 | Empty optional description. | Valid report accepted. | Pass (24 tests, 2026-12-27) |
| T009 | AC7 | Edit area, category, preset, description, score, and photos before approval. | Changes accepted and SLA recomputed internally when score changes. | Pass (24 tests, 2026-12-27) |
| T010 | AC7 | Edit and withdraw after clerk approval. | Both actions blocked. | Pass (24 tests, 2026-12-27) |
| T011 | AC8 | Score 5 SLA calculation. | Internal alert and review values match R6. | Pass (24 tests, 2026-12-27) |
| T012 | AC9 | Arabic RTL, warning, citizen statuses, hidden triage labels, and responsive CSS. | Citizen display follows R5/R8 and contains no SLA timings or internal triage labels. | Pass (24 tests, 2026-12-27) |
| T013 | AC10 | Close without photo, without clerk approval, then with both. | First two attempts stay open; both checks allow closure. | Pass (24 tests, 2026-12-27) |
| T014 | AC1 | OTP freshness, expiry, and single-use. | Code verifies once; reused and expired codes fail (ADR-002). | Pass (24 tests, 2026-12-27) |
| T015 | AC5 | Missing preset and preset from another category. | Submission rejected with exact preset message. | Pass (25 tests, 2026-12-27) |
| T016 | AC2 | Supported image signatures across File, ArrayBuffer, and Buffer inputs. | Supported signatures accepted and invalid bytes rejected. | Pass (25 tests, 2026-12-27) |
| T017 | AC3 | Priority sorting and sequential IDs. | Confirmations affect internal rank; IDs remain sequential. | Pass (25 tests, 2026-12-27) |
| T018 | AC1, AC2, AC3, AC7, AC10 | Express API persistence, OTP verification, photo validation, selected-area confirmation, edit lock, and closure guards. | API results and local files match the relevant rules. | Pass (25 tests, 2026-12-27) |
| T019 | AC2 | Missing Discomfort Score. | Submission blocked with exact score message. | Pass (25 tests, 2026-12-27) |
| T020 | AC2 | Valid and invalid Palestinian phone formats. | Only `05` plus eight digits accepted. | Pass (25 tests, 2026-12-27) |
| T021 | AC2 | Browser FileReader fallback. | Browser file bytes are validated when `arrayBuffer` is unavailable. | Pass (25 tests, 2026-12-27) |
| T022 | AC2, AC9 | Four-part name and citizen-safe status labels. | Incomplete name rejected; internal statuses map to Arabic citizen labels. | Pass (25 tests, 2026-12-27) |
| T023 | AC3 | Self-confirmation. | Citizen cannot confirm their own report; count remains unchanged. | Pass (25 tests, 2026-12-27) |
| T024 | AC3 | Wrong selected area and report without a before photo. | Both confirmations are blocked with R3 and no confirmation is recorded. | Pass (25 tests, 2026-12-27) |
| T025 | AC3 | First confirmation, self-confirmation attempt, and repeated confirmation with equivalent phone formatting. | First confirmation increments once; self and repeat attempts are blocked; count and photo list stay unchanged after blocked attempts. | Pass (25 tests, 2026-12-27) |

| T026 | AC3 | Restart API after persisting an OTP-verified phone; request the selected area with a different, stale phone query. | API restores persisted verification and still returns the area report, ID, and before photo with HTTP 200. | Pass (26 tests, 2026-12-27) |

ADR-005 remains proposed; Spec 001 and this test plan do not require 30-day phone verification caching.
