# ADR-001 — Require clerk approval and "after" photo before closing a report

Date: 2026-12-23 · Status: accepted · Decided by: Project lead with city clerk

## Context
// have to change the rate 
Before this system, about 1 in 4 closed complaints had no proof of repair, and citizens found broken lamps still dark after being marked "done".

## Decision
A report moves to `Closed` ONLY when an "after" photo is uploaded and a city clerk approves it. Missing or unclear photos keep the report open.

## Why
- Gives citizens visual proof that the issue was fixed on site.
- Keeps a city clerk accountable for every closed case.

## Options we rejected
- Auto-close when the repair team marks done — fast, but risks closing unfixed problems.
- Citizen-only approval — leaves fixed cases open forever if citizens do not reply.

## Consequences
- Every completed task waits briefly in clerk review until a clear "after" photo is checked.
//have to review it 
- Revisit after the North Zone pilot if photo reviews create a backlog.