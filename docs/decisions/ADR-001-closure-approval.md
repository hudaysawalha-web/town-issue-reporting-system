# ADR-001 — Require clerk approval and "after" photo before closing a report

Date: 2026-12-23 · Status: accepted · Decided by: Project Owner

## Context
Before this system, closed complaints had no required photo proof of repair. Citizens sometimes found broken lamps still dark after being marked "done", or could not tell if an issue was fixed without going back to the area to check in person.

## Decision
A report moves to `Closed` ONLY when an "after" photo is uploaded and a city clerk approves it. Missing or unclear photos keep the report open.

## Why
- Gives citizens visual proof that the issue was fixed on site.
- Keeps a city clerk accountable for every closed report.

## Options we rejected
- Auto-close when the repair team marks done — fast, but risks closing unfixed problems.
- Citizen-only approval — leaves fixed reports open forever if citizens do not reply.

## Consequences
- Every completed task waits briefly in clerk review until a clear "after" photo is checked.
- Revisit after the first 30 days of use if photo reviews create a clerk backlog.