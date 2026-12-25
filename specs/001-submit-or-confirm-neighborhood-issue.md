# Spec 001 — Submit or confirm a neighborhood issue

Status: approved ·  Owner: Project Owner · Decisions: ADR-001, ADR-002, ADR-003

## North Star
A citizen submits a new everyday report or confirms an open report in their area, and receives a unique case ID plus a queue estimate or is immediately told to call emergency services or visit the municipality office if outside scope.

## User stories
- As a citizen with a verified phone, I want to submit a new neighborhood issue with photos, area, category, an issue preset from R1, and a 1–5 Discomfort Score so it enters suggested triage with a case ID and queue estimate.
- As a citizen, I want to see open reports with photos in my area so I can confirm an existing case ID instead of creating a duplicate.
- As a citizen, I want to edit or withdraw my report while it is still in suggested triage.
- As a citizen submitting an out-of-scope or life-safety issue, I want an immediate clear warning so I know whether to visit the municipality office or call emergency services.

## Rules
- R1 Allowed categories: Sanitation (full/damaged bins, delayed collection, bag buildup, small recurring waste), Electricity (unlit/damaged streetlight), General Maintenance (blocked storm drains, minor outdoor leaks, broken park bench, fallen street sign).
- R2 Required fields for a new report: verified phone number (`ADR-002`), area, category,a required issue preset matching R1, 1–5 Discomfort Score, and 1–5 valid photos. Submitting 0 photos warns the user to add at least 1 photo; adding a 6th photo is blocked; corrupt or non-image files are rejected with a photo validation error. Description is optional (short preset chips or free text, no length limit).
- R3 Entering an area shows open reports with photos in that area so the citizen can confirm an existing case ID instead of creating a duplicate (no new photo needed).
- R4 Non-emergency out-of-scope requests are blocked with a notice to visit the municipality office in person.
- R5 Life-safety hazards are blocked from the queue with a warning showing emergency numbers (police, ambulance, fire).
- R6 Valid submissions stay in suggested triage with a system-generated case ID and queue estimate until a city clerk approves dispatch; blocked items log the rule ID internally and display a clear Arabic action notice to the citizen.
- R7 Internal sorting windows from submission: High (`4–5`: street-level outage or blockage affecting movement) alert at 3h / review in 4h; Medium (`2–3`: clear nuisance or repeated confirmations) alert at 36h / review in 72h; Low (`1`: minor visual defect) alert at 5d / review in 7d. These windows are used strictly internally to prioritize and order reports in the system queue and are never shown in citizen, clerk, or field repair team interfaces.
- R8 A citizen can edit or withdraw a report while it is in suggested triage; once a city clerk approves dispatch, edit and delete are locked.
- R9 All citizen-facing screens, labels, presets, and system messages must be displayed in Arabic with right-to-left (`RTL`) layout.

## Exact messages 
- Missing photo (`R2`): `"يرجى إضافة صورة واحدة على الأقل قبل إرسال البلاغ."`
- Too many photos (`R2`): `"الحد الأقصى المسموح به هو 5 صور."`
- Invalid or corrupt photo (`R2`): `"ملف الصورة غير صالح. يرجى رفع صورة صحيحة."`
- Out-of-scope non-emergency (`R4`, `R6`): `"تم حظر الطلب : هذا الطلب خارج نطاق البلاغات الإلكترونية. يرجى مراجعة مكتب البلدية شخصياً."`
- Life-safety hazard (`R5`, `R6`): `"تم حظر الطلب : خطر يهدد السلامة العامة. لا تنتظر في الدور — اتصل فوراً بخدمات الطوارئ (الشرطة، الإسعاف، الدفاع المدني)."`
- Valid submission / confirmation (`R3`, `R6`): `"تم الحفظ في الفرز المقترح. رقم البلاغ: <CASE-ID>. الوقت التقديري للدور: <ESTIMATE>."`
Missing issue preset (R2): "يرجى اختيار وصف المشكلة من القائمة قبل إرسال البلاغ."


## Acceptance criteria
- AC1 Given a valid new report with a verified phone number, area, category, selected R1 issue preset, 1–5 Discomfort Score, and 1 photo, when the citizen submits it, then it is saved in suggested triage with a case ID and queue estimate (R1, R2, R6, ADR-002).
- AC2 Given 0 photos on submit, when the citizen submits, then `"يرجى إضافة صورة واحدة على الأقل قبل إرسال البلاغ."` is shown;
given no selected issue preset, when the citizen submits, then "يرجى اختيار وصف المشكلة من القائمة قبل إرسال البلاغ." is shown; given 5 photos, when adding a 6th photo, then it is blocked with `"الحد الأقصى المسموح به هو 5 صور."`; given a corrupt or non-image file, when uploading, then it is rejected with `"ملف الصورة غير صالح. يرجى رفع صورة صحيحة."` (R2).
- AC3 Given an area with open reports, when the citizen enters that area and selects a matching report, then matching cases and photos appear and can be confirmed by case ID with no new photo (R3).
- AC4 Given a non-emergency out-of-scope request, when the citizen submits it, then submission is blocked with the Arabic municipality-visit notice and `R4` is logged internally (R4, R6).
- AC5 Given a life-safety hazard, when the citizen submits it, then submission is blocked with the Arabic emergency-services warning and `R5` is logged internally (R5, R6).
- AC6 Given a valid report with a selected R1 issue preset and empty additional details (description), when the citizen submits it, then it is still accepted (R2).
- AC7 Given a report in suggested triage, when the citizen edits or withdraws it, then the change succeeds; given the same report after clerk approval, when the citizen tries to edit or delete it, then both actions are blocked (R8).
- - AC8 Given a new report with Discomfort Score 5, when it is submitted, then its internal SLA is set to alert at 3h and review in 4h to prioritize its queue order, without displaying SLA numbers on citizen, clerk, or repair team screens (R7).
- AC9 Given any citizen-facing screen, label, preset, or system message, when it is rendered, then all visible text is in Arabic with RTL layout (R9).
- AC10 Given a report awaiting closure, when closure is attempted without both a clear "after" photo and city clerk approval, then it remains open (ADR-001).

## Out of scope
- Editing or deleting a report after a city clerk approves dispatch (R8).
- Closing a report or verifying "after" photos (ADR-001).
- Automated dispatch without clerk approval.
