# ADR-005 — 30-Day Verified Phone Caching and Re-Verification

Date: 2026-12-27 · Status: proposed · Decided by: Project Owner

## Context
Requiring an SMS OTP on every report or confirmation adds friction for repeat citizens.

## Proposed decision
Cache a verified phone number for 30 days so repeat submissions and confirmations skip OTP; require a fresh SMS OTP once the 30-day window expires.

## Why
- Cuts repeated OTP waiting time for active citizens.
- Keeps a periodic re-check to limit stale or abused numbers.

## Options we rejected
- OTP on every action: Too much friction for repeat reporting.
- Permanent verification: Higher risk of stale numbers or takeover.

## Proposed consequences
- Server/store must track verification timestamps and expiry.
- Revisit if spam or account-sharing rises during the 30-day window.