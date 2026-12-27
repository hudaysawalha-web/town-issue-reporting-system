# ADR-003 — Area-Based Duplicate Check and Report Confirmation


Date: 2026-12-24 · Status: accepted · Decided by: Project Owner

## Context
Citizens often report the same neighborhood issue more than once. Duplicate tickets create extra sorting work for city clerks, while forcing a citizen to take a new photo for an already reported street issue adds unnecessary friction.

## Decision
When a citizen selects an area, show open reports with photos in that area before final submission so they can confirm an existing case ID instead of creating a duplicate, with no new photo required.

## Why
- Cuts duplicate reports before they enter the clerk triage queue.
- Lets citizens confirm an active issue quickly without taking a new photo.
- Surfaces community urgency through confirmation counts while keeping one single case ID per issue.

## Options we rejected
- Silent auto-merging after submission: Hides active cases from citizens during reporting and creates confusion when a newly submitted ticket disappears or merges without consent.
- Blocking all new reports in an area with an open ticket: Unsafe because two separate, valid issues (such as a streetlight outage and a blocked storm drain) can occur in the same area at the same time.

## Consequences
- The reporting form must fetch and display open reports with photos as soon as a citizen picks an area, adding an extra step before final submission.
- Each report needs a confirmation counter and a guard to block citizens from confirming their own reports.
- Some duplicate reports will still slip through if citizens skip the list or look at a different area, so clerks may occasionally see repeats.
- Revisit after the first 30 days of use if citizens still submit duplicates because too many open reports appear in one area.