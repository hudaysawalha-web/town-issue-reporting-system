export const CATEGORIES = ["Sanitation", "Electricity", "General Maintenance"];

export const ISSUE_PRESETS = {
  Sanitation: ["حاوية ممتلئة أو متضررة", "تأخر جمع النفايات", "تراكم الأكياس", "تراكم نفايات متكرر"],
  Electricity: ["إنارة شارع مطفأة", "مصباح شارع متضرر"],
  "General Maintenance": ["مصرف مياه أمطار مسدود", "تسرّب خارجي بسيط", "مقعد حديقة مكسور", "لافتة شارع ساقطة"],
};

export const MESSAGES = {
  missingPhoto: "يرجى إضافة صورة واحدة على الأقل قبل إرسال البلاغ.",
  tooManyPhotos: "الحد الأقصى المسموح به هو 5 صور.",
  invalidPhoto: "ملف الصورة غير صالح. يرجى رفع صورة صحيحة.",
  missingPreset: "يرجى اختيار وصف المشكلة من القائمة قبل إرسال البلاغ.",
  outOfScope: "تم حظر الطلب : هذا الطلب خارج نطاق البلاغات الإلكترونية. يرجى مراجعة مكتب البلدية شخصياً.",
  lifeSafety: "تم حظر الطلب : خطر يهدد السلامة العامة. لا تنتظر في الدور — اتصل فوراً بخدمات الطوارئ (الشرطة، الإسعاف، الدفاع المدني).",
  success: (caseId, estimate) => `تم الحفظ في الفرز المقترح. رقم البلاغ: ${caseId}. الوقت التقديري للدور: ${estimate}.`,
  verified: "تم التحقق من رقم الهاتف بنجاح.",
};

const fileBytes = async (file) => {
  const raw = file?.file ?? file;
  if (raw?.bytes) return new Uint8Array(raw.bytes);
  if (raw?.arrayBuffer) return new Uint8Array(await raw.arrayBuffer());
  return new Uint8Array();
};

export async function isValidImage(file) {
  if (!file) return false;
  const raw = file.file ?? file;
  const bytes = await fileBytes(file);
  const type = raw.type || file.type || "";
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  const webp = bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  const gif = bytes.length >= 10 && ["GIF87a", "GIF89a"].includes(String.fromCharCode(...bytes.slice(0, 6)));
  const signatureMatches = (type === "image/jpeg" && jpeg) || (type === "image/png" && png) || (type === "image/webp" && webp) || (type === "image/gif" && gif) || ((!type || type === "application/octet-stream") && (jpeg || png || webp || gif));
  if (!signatureMatches) return false;
  if (typeof createImageBitmap === "function" && typeof Blob === "function" && raw instanceof Blob) {
    try {
      const bitmap = await createImageBitmap(raw);
      bitmap.close();
    } catch {
      return false;
    }
  }
  return true;
}

export function classifyRequest({ issuePreset = "", description = "" } = {}) {
  const text = `${issuePreset} ${description}`.toLocaleLowerCase("ar");
  const lifeSafety = /(حريق|اشتعال|انفجار|صعق|سلك\s*(?:كهرباء\s*)?(?:مكشوف|ساقط)|خط(?:وط)?\s*(?:كهرباء|ضغط\s*عال)\s*(?:مكشوف|ساقط|مقطوع)|عمود(?:\s*(?:كهرباء|إنارة))?\s*(?:ساقط|وقع|آيل\s*للسقوط)|تسرّب\s*غاز|تسرب\s*غاز|انهيار|إصابة|اصابة|حادث|خطر\s*(?:داهم|يهدد\s*السلامة)|live\s*wire|downed\s+.*line|fire|explosion|gas\s*leak)/i;
  const outOfScope = /(مسبح|إنشاء\s*(?:شارع|شبكة|مبنى|حديقة)|بناء\s*(?:شارع|شبكة|مبنى)|مشروع\s*(?:كبير|رأسمالي)|تعبيد\s*(?:كامل|شارع)|رصف\s*(?:كامل|شارع)|توسعة\s*شارع|نزاع|خلاف\s*(?:ملكية|جيران)|فاتورة|ضريبة|رسوم|مخالفة|ترخيص|new\s+(?:public\s+)?pool|public\s+(?:swimming\s+)?pool|new\s*road|major\s*construction|capital\s*project|property\s*dispute|utility\s*bill|tax\b)/i;
  if (lifeSafety.test(text)) return "lifeSafety";
  if (outOfScope.test(text)) return "outOfScope";
  return "daily";
}

export function createSmsChallenge(phone, now = Date.now(), randomValue) {
  const normalized = String(phone ?? "").replace(/\s/g, "");
  if (!/^\+?[0-9]{7,15}$/.test(normalized)) return { ok: false, message: "يرجى إدخال رقم هاتف صحيح." };
  let value = randomValue;
  if (!Number.isInteger(value)) {
    const random = new Uint32Array(1);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(random);
    else random[0] = Math.floor(Math.random() * 0x100000000);
    value = random[0];
  }
  return { ok: true, challenge: { phone: normalized, code: String(value % 1000000).padStart(6, "0"), expiresAt: now + 120000, used: false } };
}

export function consumeSmsChallenge(challenge, phone, code, now = Date.now()) {
  if (!challenge || challenge.used || challenge.phone !== String(phone ?? "").replace(/\s/g, "") || now >= challenge.expiresAt || String(code) !== challenge.code) return { ok: false, challenge };
  return { ok: true, challenge: { ...challenge, used: true } };
}

export function verifyPhone(phone, code, expectedCode = "246810") {
  const normalized = String(phone ?? "").replace(/\s/g, "");
  const validPhone = /^\+?[0-9]{7,15}$/.test(normalized);
  return { verified: validPhone && String(code) === expectedCode, phone: normalized };
}

export function computeSla(score, submittedAt = new Date()) {
  if (!Number.isInteger(Number(score)) || Number(score) < 1 || Number(score) > 5) throw new Error("R7: Discomfort Score must be 1–5");
  const scoreNumber = Number(score);
  const window = scoreNumber >= 4 ? { alertHours: 3, reviewHours: 4 } : scoreNumber >= 2 ? { alertHours: 36, reviewHours: 72 } : { alertHours: 120, reviewHours: 168 };
  const start = new Date(submittedAt);
  return {
    alertHours: window.alertHours,
    reviewHours: window.reviewHours,
    sla_alert_at: new Date(start.getTime() + window.alertHours * 3600000).toISOString(),
    sla_review_by: new Date(start.getTime() + window.reviewHours * 3600000).toISOString(),
  };
}

function comparePriority(a, b) {
  const priorityA = Number(a.discomfort_score || 1) * 100 + Number(a.confirmation_count || 0) * 20;
  const priorityB = Number(b.discomfort_score || 1) * 100 + Number(b.confirmation_count || 0) * 20;
  if (priorityA !== priorityB) return priorityB - priorityA;
  return String(a.sla_alert_at || a.created_at || "").localeCompare(String(b.sla_alert_at || b.created_at || ""));
}

export function rankSuggestedQueue(reports) {
  const queue = reports.filter((report) => report.status === "Suggested Triage").slice().sort(comparePriority);
  const ranks = new Map(queue.map((report, index) => [report.case_id, index + 1]));
  return reports.map((report) => ({ ...report, queue_rank: ranks.get(report.case_id) ?? null })).sort((a, b) => {
    if (a.status === "Suggested Triage" && b.status !== "Suggested Triage") return -1;
    if (b.status === "Suggested Triage" && a.status !== "Suggested Triage") return 1;
    if (a.status === "Suggested Triage") return a.queue_rank - b.queue_rank;
    return String(a.created_at || "").localeCompare(String(b.created_at || ""));
  });
}

export function findOpenByArea(reports, area) {
  return reports.filter((report) => report.area === area && report.status !== "Closed" && report.status !== "Withdrawn" && report.photos?.some((photo) => photo.stage === "before")).sort(comparePriority);
}

export function createBlockedLog(ruleId, area, now = new Date()) {
  return { log_id: `LOG-${now.getTime()}-${ruleId}`, rule_id: ruleId, area, created_at: now.toISOString() };
}

export async function submitReport(input, state, now = new Date()) {
  const classification = classifyRequest(input);
  if (input.lifeSafety || classification === "lifeSafety") {
    state.blockedLogs.push(createBlockedLog("R5", input.area, now));
    return { ok: false, ruleId: "R5", message: MESSAGES.lifeSafety };
  }
  if (input.outOfScope || classification === "outOfScope" || !CATEGORIES.includes(input.category)) {
    state.blockedLogs.push(createBlockedLog("R4", input.area, now));
    return { ok: false, ruleId: "R4", message: MESSAGES.outOfScope };
  }
  if (!input.verified) return { ok: false, ruleId: "R2", message: "يرجى التحقق من رقم الهاتف أولاً." };
  if (!input.area) return { ok: false, ruleId: "R2", message: "يرجى اختيار المنطقة." };
  if (!Number.isInteger(Number(input.score)) || Number(input.score) < 1 || Number(input.score) > 5) return { ok: false, ruleId: "R2", message: "يرجى اختيار درجة الانزعاج من 1 إلى 5." };
  if (!ISSUE_PRESETS[input.category]?.includes(input.issuePreset)) return { ok: false, ruleId: "R2", message: MESSAGES.missingPreset };
  const photos = input.photos ?? [];
  if (photos.length === 0) return { ok: false, ruleId: "R2", message: MESSAGES.missingPhoto };
  if (photos.length > 5) return { ok: false, ruleId: "R2", message: MESSAGES.tooManyPhotos };
  for (const photo of photos) if (!(await isValidImage(photo))) return { ok: false, ruleId: "R2", message: MESSAGES.invalidPhoto };

  state.counter = Number(state.counter || 0) + 1;
  const caseId = `CASE-${String(state.counter).padStart(3, "0")}`;
  const sla = computeSla(input.score, now);
  const report = {
    case_id: caseId,
    phone_number: input.phone,
    is_verified_account: state.accountPhones?.includes(input.phone) ?? false,
    area: input.area,
    category: input.category,
    issue_preset: input.issuePreset,
    discomfort_score: Number(input.score),
    description: input.description ?? "",
    status: "Suggested Triage",
    confirmation_count: 0,
    photos: photos.map((photo, index) => ({ photo_id: `${caseId}-P${index + 1}`, case_id: caseId, stage: "before", file_url: photo.preview || photo.url || "" })),
    created_at: now.toISOString(),
    ...sla,
  };
  state.reports.push(report);
  state.reports = rankSuggestedQueue(state.reports);
  return { ok: true, report: state.reports.find((item) => item.case_id === caseId), message: MESSAGES.success(caseId, "يُحدَّد بعد الفرز") };
}

export function confirmReport(caseId, phone, verified, state, now = new Date()) {
  if (!verified) return { ok: false, message: "يرجى التحقق من رقم الهاتف أولاً." };
  const report = state.reports.find((item) => item.case_id === caseId && item.status !== "Closed" && item.status !== "Withdrawn");
  if (!report) return { ok: false, message: "لم يتم العثور على بلاغ مفتوح بهذا الرقم." };
  state.confirmations.push({ confirmation_id: `CONF-${now.getTime()}`, case_id: caseId, phone_number: phone, created_at: now.toISOString() });
  report.confirmation_count = (report.confirmation_count ?? 0) + 1;
  state.reports = rankSuggestedQueue(state.reports);
  return { ok: true, report: state.reports.find((item) => item.case_id === caseId), message: MESSAGES.success(caseId, "يُحدَّد بعد الفرز") };
}

export function editReport(caseId, patch, state) {
  const report = state.reports.find((item) => item.case_id === caseId);
  if (!report || report.status !== "Suggested Triage") return { ok: false, message: "لا يمكن تعديل البلاغ بعد اعتماد الإرسال." };
  const classification = classifyRequest({
    issuePreset: patch.issue_preset ?? report.issue_preset,
    description: patch.description ?? report.description,
  });
  if (classification !== "daily") {
    const ruleId = classification === "lifeSafety" ? "R5" : "R4";
    state.blockedLogs.push(createBlockedLog(ruleId, patch.area ?? report.area));
    return { ok: false, ruleId, message: classification === "lifeSafety" ? MESSAGES.lifeSafety : MESSAGES.outOfScope };
  }
  if (patch.area !== undefined && !String(patch.area).trim()) return { ok: false, message: "يرجى اختيار المنطقة." };
  if (patch.category !== undefined && !CATEGORIES.includes(patch.category)) return { ok: false, message: "يرجى اختيار تصنيف المشكلة." };
  if (patch.issue_preset !== undefined && !ISSUE_PRESETS[patch.category ?? report.category]?.includes(patch.issue_preset)) return { ok: false, message: MESSAGES.missingPreset };
  if (patch.discomfort_score !== undefined && (!Number.isInteger(Number(patch.discomfort_score)) || Number(patch.discomfort_score) < 1 || Number(patch.discomfort_score) > 5)) return { ok: false, message: "يرجى اختيار درجة الانزعاج من 1 إلى 5." };
  Object.assign(report, patch);
  if (patch.discomfort_score !== undefined) Object.assign(report, computeSla(patch.discomfort_score, new Date(report.created_at)));
  state.reports = rankSuggestedQueue(state.reports);
  return { ok: true, report: state.reports.find((item) => item.case_id === caseId) };
}

export function withdrawReport(caseId, state) {
  const report = state.reports.find((item) => item.case_id === caseId);
  if (!report || report.status !== "Suggested Triage") return { ok: false, message: "لا يمكن سحب البلاغ بعد اعتماد الإرسال." };
  report.status = "Withdrawn";
  state.reports = rankSuggestedQueue(state.reports);
  return { ok: true, report: state.reports.find((item) => item.case_id === caseId) };
}

export function approveDispatch(caseId, state) {
  const report = state.reports.find((item) => item.case_id === caseId);
  if (!report || report.status !== "Suggested Triage") return { ok: false, message: "لا يمكن اعتماد هذا البلاغ." };
  report.status = "Clerk Approved";
  state.reports = rankSuggestedQueue(state.reports);
  return { ok: true, report: state.reports.find((item) => item.case_id === caseId) };
}

export function closeReport(caseId, afterPhoto, clerkApproved, state) {
  const report = state.reports.find((item) => item.case_id === caseId);
  if (!report || report.status !== "Clerk Approved" || !afterPhoto || !clerkApproved) return { ok: false, message: "لا يمكن إغلاق البلاغ قبل إرفاق صورة بعد الإصلاح واعتماد الموظف." };
  report.photos.push({ photo_id: `${caseId}-AFTER`, case_id: caseId, stage: "after", file_url: afterPhoto.url ?? "demo-after-photo" });
  report.status = "Closed";
  state.reports = rankSuggestedQueue(state.reports);
  return { ok: true, report: state.reports.find((item) => item.case_id === caseId) };
}
