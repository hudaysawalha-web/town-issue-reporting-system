# ADR-002 — Allow phone-only reporting while encouraging full accounts

Date: 2026-12-23 · Status: accepted · Decided by: Project lead with city clerk

## Context
Citizens need a fast way to report issues while walking past them, yet clerks need a way to filter out spam and track repeat reporters.

## Decision
Citizens can report or confirm an issue with only a phone number. Full registration is optional and marks reports with a "Verified Account" flag.

## Why
- Reporting takes under 30 seconds on the street without filling out a profile.
- Clerks can prioritize reports from verified accounts when triage queues are busy.

## Options we rejected
- Mandatory registration — creates friction on the street and lowers report volume.
- Completely anonymous reporting — allows spam and blocks SMS status updates.

## Consequences
- Phone-only reports enter the normal queue; full-account reports show higher trust during clerk review.
- Revisit after 30 days if spam from phone-only numbers exceeds 5% of reports.