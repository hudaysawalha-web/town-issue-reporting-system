# ADR-002 — Verify phone numbers via SMS while keeping full accounts optional

Date: 2026-12-23 · Status: accepted · Decided by: Project Owner

## Context
Citizens need a fast way to report issues while walking past them, yet clerks need real phone numbers to block spam and send status updates.

## Decision
Citizens can report or confirm an issue using only a phone number verified with a quick one-time SMS code (`Verified Phone`). Full registration is optional and adds a `Verified Account` flag.

## Why
- Reporting takes under 30 seconds on the street without filling out a profile.
- Clerks can prioritize reports from verified accounts when triage queues are busy.

## Options we rejected
- Mandatory registration — creates friction on the street and lowers report volume.
- Completely anonymous reporting — allows spam and blocks SMS status updates.

## Consequences
- Phone-only reports enter the normal queue; full-account reports show higher trust during clerk review.
- Revisit after 30 days if spam from phone-only numbers exceeds 5% of reports.