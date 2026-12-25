# Spec 001 — Submit or confirm a neighborhood issue

Status: approved ·  Owner: Project Owner · Decisions: ADR-001, ADR-002, ADR-003

## North Star
A citizen submits a new everyday report or confirms an open report in their area, and receives a unique report ID plus a queue estimate or is immediately told to call emergency services or visit the municipality office if outside scope.

## User stories
- As a citizen with a verified phone, I want to submit a new neighborhood issue with photos, area, category, an issue preset from R1, and a 1–5 Discomfort Score so it enters suggested triage with a report ID and queue estimate.
- As a citizen, I want to see open reports with photos in my area so I can confirm an existing report ID instead of creating a duplicate.
- As a citizen, I want to edit or withdraw my report while it is still in suggested triage.
- As a citizen submitting an out-of-scope or life-safety issue, I want an immediate clear warning so I know whether to visit the municipality office or call emergency services.

## Rules
- R1 Allowed categories: Sanitation (full/damaged bins, delayed collection, bag buildup, small recurring waste), Electricity (unlit/damaged streetlight), General Maintenance (blocked storm drains, minor outdoor leaks, broken park bench, fallen street sign).
- R2 Required fields for a new report: A report submission requires a verified phone number (`05` followed by 8 digits), the citizen's four-part full name, area, category, an R1 issue preset, a 1–5 Discomfort Score, and 1–5 valid photos.
- R3 Duplicate Confirmation & Self-Confirmation Guard: Entering an area shows open reports with photos and report IDs in that area so citizens can confirm an existing report to increment confirmations and boost priority without uploading a new photo. The citizen who submitted a report cannot confirm their own report.
- R4 Blocked requests: Non-emergency out-of-scope requests direct the citizen to visit the municipality; life-safety hazards are blocked with emergency numbers (police, ambulance, fire); 
- R5 Triage and status: Valid reports keep a sequential report ID in internal suggested triage until clerk approval; blocked items log their rule ID internally; citizen UI (`R8`, including "بلاغاتي") shows status tracking only, with no raw triage labels, queues, or clerk lists.
- R6 Internal sorting windows from submission: High (`4–5`: street-level outage or blockage affecting movement) alert at 3h / review in 4h; Medium (`2–3`: clear nuisance or repeated confirmations) alert at 36h / review in 72h; Low (`1`: minor visual defect) alert at 5d / review in 7d. These windows are used strictly internally to prioritize and order reports in the system queue and are never shown in citizen, clerk, or field repair team interfaces.
- R7 Edit and withdraw: Citizens can edit or withdraw a report while in suggested triage; clerk approval locks both.
- R8  Localization and layout: All citizen-facing screens, labels, presets, and notices use Arabic `RTL` and adapt responsively to mobile and desktop screens.

## Exact messages 
- Missing photo (`R2`): `"يرجى إضافة صورة واحدة على الأقل قبل إرسال البلاغ."`
- Too many photos (`R2`): `"الحد الأقصى المسموح به هو 5 صور."`
- Invalid or corrupt photo (`R2`): `"ملف الصورة غير صالح. يرجى رفع صورة صحيحة."`
- Out-of-scope non-emergency (`R4`, `R6`): `"تم حظر الطلب : هذا الطلب خارج نطاق البلاغات الإلكترونية. يرجى مراجعة مكتب البلدية شخصياً."`
- Life-safety hazard (`R5`, `R6`): `"تم حظر الطلب : خطر يهدد السلامة العامة. لا تنتظر في الدور — اتصل فوراً بخدمات الطوارئ (الشرطة، الإسعاف، الدفاع المدني)."`
- Valid submission / confirmation (`R3`, `R6`): `"تم الحفظ في الفرز المقترح. رقم البلاغ: <REP-ID>. الوقت التقديري للدور: <ESTIMATE>."`
Missing issue preset (R2): "يرجى اختيار وصف المشكلة من القائمة قبل إرسال البلاغ."

## Acceptance criteria
- AC1 Given a valid new report with a verified phone number (`05` followed by 8 digits), four-part full name, area, category, selected R1 issue preset, 1–5 Discomfort Score, and 1 photo, when the citizen submits it, then it is saved in internal suggested triage with a sequential report ID and status tracking (R1, R2, R5, ADR-002).
- AC2 Given 0 photos on submit, when the citizen submits, then `"يرجى إضافة صورة واحدة على الأقل قبل إرسال البلاغ."` is shown; given no selected issue preset, when the citizen submits, then `"يرجى اختيار وصف المشكلة من القائمة قبل إرسال البلاغ."` is shown; given a missing/incomplete four-part name or invalid phone format, when submitting, then a clear Arabic validation notice is shown; given 5 photos, when adding a 6th photo, then it is blocked with `"الحد الأقصى المسموح به هو 5 صور."`; given a corrupt or non-image file, when uploading, then it is rejected with `"ملف الصورة غير صالح. يرجى رفع صورة صحيحة."` (R2).
- AC3 Given an area with open reports, when a verified citizen enters that area and selects a matching report submitted by another citizen, then matching open reports and photos appear and can be confirmed by report ID with no new photo; attempting to confirm the citizen's own report is blocked with a clear Arabic notice (R3).
- AC4 Given a non-emergency out-of-scope request, when the citizen submits it, then submission is blocked with the Arabic municipality-visit notice and `R4` is logged internally (R4, R5).
- AC5 Given a life-safety hazard, when the citizen submits it, then submission is blocked with the Arabic emergency-services warning and `R4` is logged internally (R4, R5).
- AC6 Given a valid report with a selected R1 issue preset and empty additional details (description), when the citizen submits it, then it is still accepted (R2).
- AC7 Given a report in suggested triage, when the citizen edits or withdraws it, then the change succeeds; given the same report after clerk approval, when the citizen tries to edit or delete it, then both actions are blocked (R7).
- AC8 Given a new report with Discomfort Score 5, when it is submitted, then its internal SLA is set to alert at 3h and review in 4h to prioritize its queue order, without displaying SLA numbers on citizen, clerk, or repair team screens (R6).
- AC9 Given any citizen-facing screen, label, preset, or system message, when it is rendered on mobile or desktop viewports, then all visible text is in Arabic with responsive RTL layout, and raw "Suggested Triage" labels, internal queues, and municipal clerk lists remain hidden (R5, R8).
- AC10 Given a report awaiting closure, when closure is attempted without both a clear "after" photo and city clerk approval, then it remains open (ADR-001).

## Out of scope
- Editing or deleting a report after a city clerk approves dispatch (R7).
- Closing a report or verifying "after" photos (ADR-001).
- Automated dispatch without clerk approval.