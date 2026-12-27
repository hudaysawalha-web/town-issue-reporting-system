# Spec 001 — Submit or confirm a neighborhood issue

Status: approved ·  Owner: Project Owner · Decisions: ADR-001, ADR-002, ADR-003. ADR-005 remains proposed and is not an active requirement for this spec.

## North Star
A citizen submits a new everyday report or confirms an open report in their area, and receives a unique report ID, while a persistent warning guides them to call emergency services for life-safety hazards or visit the municipality office for issues outside the allowed list.

## User stories
- As a citizen with a verified phone, I want to submit a new neighborhood issue with photos, area, category, an issue preset from R1, and a 1–5 Discomfort Score so it enters suggested triage with a report ID .
- As a citizen, I want to see open reports with photos in my area so I can confirm an existing report ID instead of creating a duplicate.
- As a citizen, I want to edit or withdraw my report while it is still in suggested triage.
- As a citizen, I want to see a clear, permanent notice before submitting so I know to call emergency services for life-safety hazards or visit the municipality office for requests outside the R1 list.

## Rules
- R1 Allowed categories: Sanitation (full/damaged bins, delayed collection, bag buildup, small recurring waste), Electricity (unlit/damaged streetlight), General Maintenance (blocked storm drains, minor outdoor leaks, broken park bench, fallen street sign).
- R2 Required fields for a new report: A report submission requires a verified phone number (`05` followed by 8 digits), the citizen's four-part full name, area, category, an R1 issue preset, a 1–5 Discomfort Score, and 1–5 valid photos.
- R3 Duplicate Confirmation & Self-Confirmation Guard: Entering an area shows open reports with photos and report IDs in that area so citizens can confirm an existing report to increment confirmations and boost priority without uploading a new photo. The server accepts confirmation only when the report is open, has a before photo, and belongs to the selected area. A verified citizen can confirm a given report at most once, and cannot confirm their own report.
- R4 Persistent scope & safety notice: Citizen screens permanently show a clear Arabic warning to call emergency services in Palestine (Police `100`, Ambulance `101`, Civil Defense `102`) for life-safety hazards, or visit the municipality office in person for issues outside the R1 presets.
- R5 Triage and status: Valid reports keep a sequential report ID in internal suggested triage until clerk approval; citizen UI (`R8`, including "بلاغاتي") shows status tracking only, with no raw triage labels, queues, or clerk lists.
- R6 Internal sorting windows from submission: High (`4–5`: street-level outage or blockage affecting movement) alert at 3h / review in 4h; Medium (`2–3`: clear nuisance or repeated confirmations) alert at 36h / review in 72h; Low (`1`: minor visual defect) alert at 5d / review in 7d. These windows are used strictly internally to prioritize and order reports in the system queue and are never shown in citizen, clerk, or field repair team interfaces.
- R7 Edit and withdraw: Citizens can edit or withdraw a report while in suggested triage; clerk approval locks both.
- R8  Localization and layout: All citizen-facing screens, labels, presets, and notices use Arabic `RTL` and adapt responsively to mobile and desktop screens.

## Exact messages
- Missing photo (`R2`): `"يرجى إضافة صورة واحدة على الأقل قبل إرسال البلاغ."`
- Too many photos (`R2`): `"الحد الأقصى المسموح به هو 5 صور."`
- Invalid or corrupt photo (`R2`): `"ملف الصورة غير صالح. يرجى رفع صورة صحيحة."`
- Missing issue preset (`R2`): `"يرجى اختيار وصف المشكلة من القائمة قبل إرسال البلاغ."`
- Out-of-scope request (`R4`): "تم حظر الطلب : هذا الطلب خارج نطاق البلاغات الإلكترونية. يرجى مراجعة مكتب البلدية شخصياً."
- Life-safety request (`R4`): "تم حظر الطلب : خطر يهدد السلامة العامة. لا تنتظر في الدور — اتصل فوراً بخدمات الطوارئ (الشرطة، الإسعاف، الدفاع المدني)."
- Persistent scope & emergency warning (`R4`): `"تنبيه: هذا النظام مخصص للبلاغات اليومية المحددة في القائمة فقط. في حال وجود خطر يهدد السلامة العامة اتصل فوراً بالطوارئ (الشرطة: 100، الإسعاف: 101، الدفاع المدني: 102)، وللطلبات الأخرى خارج القائمة يرجى مراجعة مكتب البلدية شخصياً."`
- Valid submission / confirmation (`R3`, `R5`): `"تم الحفظ. رقم البلاغ: <REP-ID>. الحالة: قيد المراجعة."`

## Acceptance criteria
- AC1 Given a valid report (`R2`) with 1 photo, when the citizen submits it, then it is saved in internal suggested triage with a sequential report ID and status tracking (`R5`, `ADR-002`).
- AC2 Given invalid `R2` inputs (0 photos, no preset, missing/incomplete name, invalid phone, 6th photo, or corrupt/non-image file), when the citizen submits or uploads, then the matching Arabic message from Exact messages is shown (`R2`).
- AC3 Given open reports in an area, when a verified citizen confirms another citizen's report by report ID without a new photo (or tries to confirm their own or repeat a confirmation on the same report), then confirmations increment only on the first valid confirmation while self-confirmation and duplicate confirmations are blocked (`R3`).
- AC4 Given any citizen reporting screen or a submitted request outside the daily scope or presenting a life-safety hazard, when it is rendered or evaluated, then the persistent Arabic warning from `R4` (including `100`, `101`, `102` and municipality visit) is visible and the request is blocked with the matching Arabic notice (`R4`, `R8`).
- AC5 Given a preset outside the selected `R1` category, when the citizen submits it, then submission is rejected with "يرجى اختيار وصف المشكلة من القائمة قبل إرسال البلاغ." (`R1`, `R2`).
- AC6 Given a valid report (`R2`) with an empty optional description, when the citizen submits it, then it is accepted (`R2`).
- AC7 Given a report in suggested triage, when the citizen edits or withdraws it (before vs. after clerk approval), then changes succeed before approval and are blocked after approval (`R7`).
- AC8 Given a new report with Discomfort Score `5`, when it is submitted, then its internal `R6` SLA is set without showing SLA numbers in any UI (`R6`).
- AC9 Given any citizen-facing screen on mobile or desktop, when it is rendered, then `R8` layout and `R5` visibility rules hold (`R5`, `R8`).
- AC10 Given a report awaiting closure, when closure is attempted without both a clear "after" photo and clerk approval, then it remains open (`ADR-001`).

## Out of scope
- Editing or deleting a report after a city clerk approves dispatch (`R7`).
- Closing a report or verifying "after" photos (`ADR-001`).
- Automated dispatch without clerk approval.