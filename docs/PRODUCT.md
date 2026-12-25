# Product Overview — Town Issue Reporting System

## The problem 
Until December 2026 citizens reported everyday issues (overflowing bins, broken streetlights, minor leaks, and small street defects) through scattered Facebook posts, phone calls, and verbal messages. City clerks spent hours sorting duplicate complaints by hand —often seeing 15 separate messages about the same bin without area grouping— while citizens waited without knowing if their report was received, when its turn would come, or seeing proof that it was fixed.

## North Star
Arabic platform for everyday town problems so citizens report once, avoid duplicates, and follow their issue until a verified photo proves it is fixed.

## Users
| Who | What they need |
|---|---|
| Citizens | A single, easy way to report or confirm neighborhood issues without repeating complaints, plus clear visibility into their queue estimate and visible proof that the problem was actually fixed |
| City Clerks | Relief from manual duplicate sorting, full control over which tasks get dispatched, and reliable visual proof before closing any report (`ADR-001`) |
| Field Repair Teams | Prioritized field tasks and a simple way to submit "after" photos plus severity-match feedback |


## Glossary
| Word | Meaning |
|---|---|
| Report | A citizen submission for an everyday town issue in an allowed category, given a unique report ID (e.g., `REP-001`). |
| Confirm | Linking a citizen's confirmation to an existing open report in the same area via its report ID without a new photo or duplicate record to boost priority and update the queue estimate |
| Suggested Triage | Advisory system sorting (category, urgency, department) that never dispatches a task without city clerk approval |
| Proof of Closure | Mandatory rule blocking report closure until an "after" photo is uploaded and approved by a city clerk against the "before" photo |
| Queue Estimate | Approximate count of open reports ahead in the same department, shown for transparency rather than as a fixed deadline |


## Not our goals
- Not for major construction or capital budgets (no full street paving, new networks, or tenders).
- Not for violations, fines, or legal enforcement (no citations, warnings, or licensing rulings).
- Not a billing or payment system (no utility bills, taxes, or financial settlements).
- Not for personal or property disputes (no neighbor, boundary, or ownership conflicts).
- Not a replacement for emergency services (life-safety hazards redirect immediately to emergency lines).
- No automatic dispatch or closure without city clerk approval and a verified "after" photo (`ADR-001`).