import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import {
  ISSUE_PRESETS,
  MESSAGES,
  canEditCitizenReport,
  citizenStatusLabel,
  approveDispatch,
  classifyRequest,
  closeReport,
  computeSla,
  confirmReport,
  consumeSmsChallenge,
  createSmsChallenge,
  editReport,
  findOpenByArea,
  isValidPhone,
  isValidFullName,
  isValidImage,
  normalizePhone,
  rankSuggestedQueue,
  submitReport,
  validateImage,
  withdrawReport,
} from "../src/services/triage.js";
import os from "node:os";
import path from "node:path";
import { createApp } from "../server/index.js";

const at = new Date("2026-12-25T10:00:00.000Z");
const jpeg = (name = "photo.jpg") => ({ name, type: "image/jpeg", bytes: [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0xff, 0xd9], preview: "data:image/jpeg;base64,/9j/2Q==" });
const png = () => ({ name: "photo.png", type: "image/png", bytes: [137, 80, 78, 71, 13, 10, 26, 10, 0, 0], preview: "data:image/png;base64,iVBORw0KGgo=" });
const webp = () => ({ name: "photo.webp", type: "image/webp", bytes: [...new TextEncoder().encode("RIFF"), 0, 0, 0, 0, ...new TextEncoder().encode("WEBP")], preview: "data:image/webp;base64,UklGRg==" });
const gif = () => ({ name: "photo.gif", type: "image/gif", bytes: [...new TextEncoder().encode("GIF89a"), 1, 0, 1, 0], preview: "data:image/gif;base64,R0lGODlh" });
const blank = () => ({ counter: 0, reports: [], confirmations: [], blockedLogs: [], accountPhones: [] });
const base = (overrides = {}) => ({ verified: true, phone: "0512345678", fullName: "أحمد محمد علي حسن", area: "وسط البلد", category: "Sanitation", issuePreset: ISSUE_PRESETS.Sanitation[0], score: 3, description: "", photos: [jpeg()], ...overrides });

test("T001 AC1: clean live backend starts empty and a valid report receives REP-001", async () => {
  const state = blank();
  assert.deepEqual(state.reports, []);
  const result = await submitReport(base(), state, at);
  assert.equal(result.ok, true);
  assert.equal(result.report.case_id, "REP-001");
  assert.equal(result.report.issue_preset, ISSUE_PRESETS.Sanitation[0]);
  assert.equal(result.report.status, "Suggested Triage");
});

test("T022 AC2, AC9: a four-part name is required and citizen statuses hide internal values", async () => {
  assert.equal(isValidFullName("أحمد محمد علي حسن"), true);
  assert.equal(isValidFullName("أحمد محمد علي"), false);
  const rejected = await submitReport(base({ fullName: "أحمد محمد علي" }), blank(), at);
  assert.equal(rejected.message, MESSAGES.invalidFullName);
  assert.equal(citizenStatusLabel("Suggested Triage"), "قيد المراجعة");
  assert.equal(citizenStatusLabel("Clerk Approved"), "معتمد");
  assert.equal(citizenStatusLabel("Closed"), "مغلق");
  assert.equal(canEditCitizenReport({ status: "Suggested Triage" }), true);
  assert.equal(canEditCitizenReport({ status: "Clerk Approved" }), false);
});

test("T002 AC2: zero photos show the exact missing-photo message", async () => {
  const result = await submitReport(base({ photos: [] }), blank(), at);
  assert.equal(result.ok, false);
  assert.equal(result.message, MESSAGES.missingPhoto);
});

test("T003 AC2: sixth photo is blocked with the exact maximum message", async () => {
  const result = await submitReport(base({ photos: Array.from({ length: 6 }, (_, index) => jpeg(`p${index}.jpg`)) }), blank(), at);
  assert.equal(result.ok, false);
  assert.equal(result.message, MESSAGES.tooManyPhotos);
});

test("T004 AC2: a text file named photo.jpg fails image signature validation", async () => {
  const fake = { name: "photo.jpg", type: "image/jpeg", bytes: [...new TextEncoder().encode("not an image")] };
  const result = await submitReport(base({ photos: [fake] }), blank(), at);
  assert.equal(result.ok, false);
  assert.equal(result.message, MESSAGES.invalidPhoto);
});

test("T005 AC3: open reports can be confirmed without a new photo and confirmation boosts queue rank", () => {
  const state = {
    ...blank(),
    reports: [
      { case_id: "REP-001", area: "وسط البلد", status: "Suggested Triage", discomfort_score: 2, confirmation_count: 0, sla_alert_at: "2026-12-26T00:00:00.000Z", photos: [{ stage: "before", file_url: jpeg().preview }] },
      { case_id: "REP-002", area: "وسط البلد", status: "Suggested Triage", discomfort_score: 2, confirmation_count: 1, sla_alert_at: "2026-12-27T00:00:00.000Z", photos: [{ stage: "before", file_url: jpeg().preview }] },
    ],
  };
  assert.equal(findOpenByArea(state.reports, "وسط البلد")[0].case_id, "REP-002");
  const result = confirmReport("REP-001", "0512345680", true, state, "وسط البلد", at);
  assert.equal(result.ok, true);
  assert.equal(result.report.confirmation_count, 1);
  assert.equal(result.report.photos.length, 1);
  assert.equal(result.report.queue_rank, 1);
  const repeated = confirmReport("REP-001", "0512345680", true, state, "وسط البلد", at);
  assert.equal(repeated.ok, false);
  assert.equal(repeated.ruleId, "R3");
  assert.equal(result.report.confirmation_count, 1);
});

test("T024 AC3: confirmation is limited to an open report in the selected area", async () => {
  const state = blank();
  const created = await submitReport(base(), state, at);
  const wrongArea = confirmReport(created.report.case_id, "0512345680", true, state, "حيّ النخيل", at);
  assert.equal(wrongArea.ok, false);
  assert.equal(wrongArea.ruleId, "R3");
  assert.equal(state.confirmations.length, 0);
  const noBeforePhoto = { ...blank(), reports: [{ ...created.report, photos: [] }] };
  const missingPhoto = confirmReport(created.report.case_id, "0512345680", true, noBeforePhoto, "وسط البلد", at);
  assert.equal(missingPhoto.ok, false);
  assert.equal(missingPhoto.ruleId, "R3");
});

test("T025 AC3: each normalized verified citizen confirms an open report once", async () => {
  const state = blank();
  const submitted = await submitReport(base(), state, at);
  const originalPhotos = structuredClone(submitted.report.photos);
  const first = confirmReport(submitted.report.case_id, "05 1234-5680", true, state, "وسط البلد", at);
  assert.equal(first.ok, true);
  assert.equal(first.report.confirmation_count, 1);
  assert.equal(state.confirmations.length, 1);
  assert.equal(state.confirmations[0].phone_number, "0512345680");

  const self = confirmReport(submitted.report.case_id, "05 1234-5678", true, state, "وسط البلد", at);
  assert.equal(self.ok, false);
  assert.equal(self.ruleId, "R3");
  assert.equal(self.message, "هذا بلاغك، لا يمكنك تأكيده.");
  assert.equal(submitted.report.confirmation_count, 1);

  const repeated = confirmReport(submitted.report.case_id, "0512345680", true, state, "وسط البلد", at);
  assert.equal(repeated.ok, false);
  assert.equal(repeated.ruleId, "R3");
  assert.equal(repeated.message, MESSAGES.alreadyConfirmed);
  assert.equal(submitted.report.confirmation_count, 1);
  assert.equal(state.confirmations.length, 1);
  assert.deepEqual(submitted.report.photos, originalPhotos);
});

test("T026 AC3: area lookup returns open report photos after restart with a stale phone query", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "town-area-restart-"));
  const dataDir = path.join(root, "data");
  const uploadDir = path.join(root, "uploads");
  const firstApp = createApp({ dataDir, uploadDir, randomInt: () => 123456 });
  await firstApp.locals.storage.initialize();
  await firstApp.locals.storage.mutate((state) => {
    state.counter = 1;
    state.reports.push({
      case_id: "REP-001",
      phone_number: "0512345678",
      area: "وسط البلد",
      category: "Sanitation",
      issue_preset: ISSUE_PRESETS.Sanitation[0],
      status: "Suggested Triage",
      confirmation_count: 0,
      photos: [{ photo_id: "REP-001-P1", case_id: "REP-001", stage: "before", file_url: "/uploads/before.jpg" }],
    });
  });
  const firstServer = firstApp.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => { firstServer.once("listening", resolve); firstServer.once("error", reject); });
  const firstOrigin = `http://127.0.0.1:${firstServer.address().port}`;
  const postJson = async (origin, route, body) => {
    const response = await fetch(`${origin}${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { response, body: await response.json() };
  };
  const verifiedPhone = "0512345680";
  await postJson(firstOrigin, "/api/otp/request", { phone: verifiedPhone });
  const verified = await postJson(firstOrigin, "/api/otp/verify", { phone: verifiedPhone, code: "123456" });
  assert.equal(verified.response.status, 200);
  assert.deepEqual((await firstApp.locals.storage.read()).verifiedPhones, [verifiedPhone]);
  await new Promise((resolve) => firstServer.close(resolve));

  const restartedApp = createApp({ dataDir, uploadDir, randomInt: () => 654321 });
  const restartedServer = restartedApp.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => { restartedServer.once("listening", resolve); restartedServer.once("error", reject); });
  t.after(async () => {
    await new Promise((resolve) => restartedServer.close(resolve));
    await rm(root, { recursive: true, force: true });
  });
  const areaUrl = `/api/reports?area=${encodeURIComponent("وسط البلد")}&phone=0512345699`;
  const areaResponse = await fetch(`http://127.0.0.1:${restartedServer.address().port}${areaUrl}`);
  const reports = await areaResponse.json();
  assert.equal(areaResponse.status, 200);
  assert.equal(restartedApp.locals.verifiedPhones.has(verifiedPhone), true);
  assert.equal(restartedApp.locals.verifiedPhones.has("0512345699"), false);
  const restoredCitizenReports = await fetch(`http://127.0.0.1:${restartedServer.address().port}/api/reports?phone=${verifiedPhone}`);
  assert.equal(restoredCitizenReports.status, 200);
  assert.equal(reports[0].case_id, "REP-001");
  assert.equal(reports[0].photos[0].stage, "before");
  assert.equal(reports[0].photos[0].file_url, "/uploads/before.jpg");
});

test("T023 AC3: citizens cannot confirm their own report", async () => {
  const state = blank();
  const submitted = await submitReport(base(), state, at);
  const result = confirmReport(submitted.report.case_id, "0512345678", true, state, "وسط البلد", at);
  assert.equal(result.ok, false);
  assert.equal(result.message, "هذا بلاغك، لا يمكنك تأكيده.");
  assert.equal(submitted.report.confirmation_count, 0);
});

test("T006 AC4: out-of-scope text is classified, blocked and logged as R4", async () => {
  const state = blank();
  const result = await submitReport(base({ description: "طلب إنشاء مسبح عام جديد" }), state, at);
  assert.equal(classifyRequest({ description: "طلب إنشاء مسبح عام جديد" }), "outOfScope");
  assert.equal(classifyRequest({ description: "request a new public swimming pool" }), "outOfScope");
  assert.equal(result.ok, false);
  assert.equal(result.message, MESSAGES.outOfScope);
  assert.equal(state.blockedLogs[0].rule_id, "R4");
});

test("T007 AC4: life-safety text is classified, blocked and logged as R4", async () => {
  const state = blank();
  const result = await submitReport(base({ description: "downed live power line" }), state, at);
  assert.equal(classifyRequest({ description: "downed live power line" }), "lifeSafety");
  assert.equal(classifyRequest({ description: "عمود كهرباء ساقط" }), "lifeSafety");
  assert.equal(result.ok, false);
  assert.equal(result.message, MESSAGES.lifeSafety);
  assert.equal(state.blockedLogs[0].rule_id, "R4");
});

test("T008 AC6: empty additional details are accepted when an R1 issue preset is selected", async () => {
  const result = await submitReport(base({ description: "" }), blank(), at);
  assert.equal(result.ok, true);
  assert.equal(result.report.description, "");
});

test("T009 AC7: citizen can edit area, category, preset, description, score and photos before approval", async () => {
  const state = blank();
  const created = await submitReport(base(), state, at);
  const blockedEdit = editReport(created.report.case_id, { description: "حريق في مبنى" }, state);
  assert.equal(blockedEdit.ok, false);
  assert.equal(blockedEdit.ruleId, "R4");
  assert.equal(state.blockedLogs.at(-1).rule_id, "R4");
  const updated = editReport(created.report.case_id, {
    area: "حيّ النخيل",
    category: "Electricity",
    issue_preset: ISSUE_PRESETS.Electricity[0],
    description: "وصف معدّل",
    discomfort_score: 5,
    photos: [{ photo_id: "REP-001-EDIT-P1", case_id: "REP-001", stage: "before", file_url: png().preview }],
  }, state);
  assert.equal(updated.ok, true);
  assert.equal(updated.report.area, "حيّ النخيل");
  assert.equal(updated.report.category, "Electricity");
  assert.equal(updated.report.issue_preset, ISSUE_PRESETS.Electricity[0]);
  assert.equal(updated.report.discomfort_score, 5);
  assert.equal(updated.report.photos[0].file_url, png().preview);
  assert.equal(updated.report.sla_review_by, "2026-12-25T14:00:00.000Z");
  assert.equal(withdrawReport(created.report.case_id, state).ok, true);
});

test("T010 AC7: clerk approval locks citizen editing and withdrawal", async () => {
  const state = blank();
  const created = await submitReport(base(), state, at);
  assert.equal(approveDispatch(created.report.case_id, state).ok, true);
  assert.equal(editReport(created.report.case_id, { description: "تغيير" }, state).ok, false);
  assert.equal(withdrawReport(created.report.case_id, state).ok, false);
});

test("T011 AC8: R7 SLA dates remain internal and score 5 uses the high window", () => {
  const sla = computeSla(5, at);
  assert.equal(sla.alertHours, 3);
  assert.equal(sla.reviewHours, 4);
  assert.equal(sla.sla_alert_at, "2026-12-25T13:00:00.000Z");
  assert.equal(sla.sla_review_by, "2026-12-25T14:00:00.000Z");
});

test("T012 AC9: citizen UI stays Arabic RTL and does not show SLA time windows", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(html, /lang="ar"\s+dir="rtl"/);
  assert.match(app, /dir="rtl"/);
  assert.match(app, /الخطوة \{STEP_NUMBERS\[step\]\} من ٣/);
  assert.doesNotMatch(app, /٣–٤ س|٣٦–٧٢ س|٥–٧ أيام/);
  assert.doesNotMatch(app, /★|☆/);
  assert.doesNotMatch(app, /هل الحالة خارج نطاق البلاغات أو تهدد السلامة/);
  assert.match(app, /بلاغاتي/);
  assert.match(app, /الشرطة: 100، الإسعاف: 101، الدفاع المدني: 102/);
  assert.match(app, /scope-warning/);
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /@media \(max-width: 540px\)/);
  assert.match(app, /issuePreset/);
  assert.match(app, /const \[score, setScore\] = useState\(null\)/);
  assert.doesNotMatch(app, /إعادة العرض|إنشاء حساب/);
  assert.match(app, /photos\.length\} \/ 5/);
  assert.match(app, /الاسم الرباعي/);
  assert.match(app, /URL\.revokeObjectURL/);
  assert.doesNotMatch(app, /Suggested Triage|موظف البلدية|قائمة البلدية|الفرز المقترح|الوقت التقديري للدور|queue-card|queue-list/);
});

test("T013 AC10: closure requires clerk approval and an after photo (ADR-001)", () => {
  const state = { ...blank(), reports: [{ case_id: "REP-001", status: "Clerk Approved", photos: [] }] };
  assert.equal(closeReport("REP-001", null, true, state).ok, false);
  assert.equal(closeReport("REP-001", { url: "demo:after" }, false, state).ok, false);
  assert.equal(closeReport("REP-001", { url: "demo:after" }, true, state).ok, true);
  assert.equal(state.reports[0].status, "Closed");
});

test("T014 AC1: SMS code is fresh, expires after two minutes and is single-use", () => {
  const first = createSmsChallenge("0512345678", 1000, 12345);
  const second = createSmsChallenge("0512345678", 1000, 54321);
  assert.equal(first.challenge.code, "012345");
  assert.equal(second.challenge.code, "054321");
  assert.notEqual(first.challenge.code, second.challenge.code);
  const verified = consumeSmsChallenge(first.challenge, "0512345678", "012345", 1001);
  assert.equal(verified.ok, true);
  assert.equal(consumeSmsChallenge(verified.challenge, "0512345678", "012345", 1002).ok, false);
  assert.equal(consumeSmsChallenge(second.challenge, "0512345678", "054321", 121000).ok, false);
});

test("T020 AC2: phone validation accepts 05 plus eight digits and rejects other formats", () => {
  assert.equal(normalizePhone("05 1234-5678"), "0512345678");
  assert.equal(isValidPhone("05 1234-5678"), true);
  assert.equal(isValidPhone("0512345678"), true);
  assert.equal(isValidPhone("0012345678"), false);
  assert.equal(isValidPhone("051234567"), false);
  assert.equal(createSmsChallenge("0012345678").message, MESSAGES.invalidPhone);
  assert.equal(consumeSmsChallenge(null, "0012345678", "123456").message, MESSAGES.invalidPhone);
});

test("T015 AC5: issue preset is required and must belong to the selected R1 category", async () => {
  const missing = await submitReport(base({ issuePreset: "" }), blank(), at);
  const wrongCategory = await submitReport(base({ category: "Electricity", issuePreset: ISSUE_PRESETS.Sanitation[0] }), blank(), at);
  assert.equal(missing.message, MESSAGES.missingPreset);
  assert.equal(wrongCategory.message, MESSAGES.missingPreset);
});

test("T019 AC2: a citizen must explicitly choose a Discomfort Score before submission", async () => {
  const result = await submitReport(base({ score: null }), blank(), at);
  assert.equal(result.ok, false);
  assert.equal(result.message, "يرجى اختيار درجة الانزعاج من 1 إلى 5.");
  assert.throws(() => computeSla(null, at), /Discomfort Score must be 1–5/);
});

test("T016 AC2: JPEG, PNG, WEBP and GIF signatures are accepted from File, ArrayBuffer, and Buffer bytes", async () => {
  assert.equal(await isValidImage(jpeg()), true);
  assert.equal(await isValidImage(png()), true);
  assert.equal(await isValidImage(webp()), true);
  assert.equal(await isValidImage(gif()), true);
  assert.equal(await isValidImage({ ...jpeg(), type: "application/octet-stream" }), true);
  assert.equal(await isValidImage({ ...png(), type: "image/jpeg" }), true, "actual bytes take precedence over browser MIME labels");
  assert.equal(await isValidImage({ ...gif(), bytes: [...new TextEncoder().encode("not a gif")] }), false);
  const arrayBufferFile = { type: "", arrayBuffer: async () => Uint8Array.from(jpeg().bytes).buffer };
  assert.equal(await isValidImage(arrayBufferFile), true, "browser File.arrayBuffer() bytes are recognized even without a MIME type");
  const paddedBuffer = Buffer.concat([Buffer.from([1, 2]), Buffer.from(png().bytes), Buffer.from([3, 4])]);
  const bufferSlice = paddedBuffer.subarray(2, paddedBuffer.length - 2);
  assert.equal(await isValidImage({ type: "image/png", bytes: bufferSlice }), true, "Buffer views preserve byteOffset and byteLength");
  assert.match((await validateImage({ type: "image/jpeg", bytes: [0x74, 0x65, 0x78, 0x74] })).reason, /No supported JPEG, PNG, WebP, or GIF signature/);
});

test("T021 AC2: FileReader reads a browser file when arrayBuffer is unavailable", async (t) => {
  const original = globalThis.FileReader;
  t.after(() => { if (original === undefined) delete globalThis.FileReader; else globalThis.FileReader = original; });
  globalThis.FileReader = class {
    readAsArrayBuffer() { this.result = Uint8Array.from(jpeg().bytes).buffer; this.onload(); }
  };
  assert.equal(await isValidImage({ name: "elctric.png", type: "image/png", size: 13 }), true);
});

test("T017 AC3: queue ranking uses priority and confirmations while case IDs remain sequential", async () => {
  const state = blank();
  await submitReport(base({ score: 2 }), state, at);
  await submitReport(base({ score: 4 }), state, new Date(at.getTime() + 1000));
  assert.equal(state.reports.find((report) => report.case_id === "REP-001").queue_rank, 2);
  assert.equal(state.reports.find((report) => report.case_id === "REP-002").queue_rank, 1);
  assert.deepEqual(rankSuggestedQueue(state.reports).map((report) => report.case_id), ["REP-002", "REP-001"]);
});

test("T018 AC1-AC3, AC10: Express API persists reports and enforces verification, confirmation, photo, and closure guards", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "town-issue-api-"));
  const dataDir = path.join(root, "data");
  const uploadDir = path.join(root, "uploads");
  const fixture = JSON.parse(await readFile(new URL("../src/data/seed-reports.json", import.meta.url), "utf8"));
  assert.equal(fixture.reports.length, 2, "test-only fixture stays separate from runtime state");
  const app = createApp({ dataDir, uploadDir, randomInt: () => 123456 });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => { server.once("listening", resolve); server.once("error", reject); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await rm(root, { recursive: true, force: true }); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const json = async (route, options = {}) => {
    const response = await fetch(`${origin}${route}`, options);
    return { response, body: await response.json() };
  };
  const phone = "0512345679";
  const uploadedBytes = Buffer.from(jpeg().bytes);
  const requested = await json("/api/otp/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone }) });
  const invalidRequest = await json("/api/otp/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: "0012345678" }) });
  assert.equal(invalidRequest.response.status, 400);
  assert.equal(invalidRequest.body.message, MESSAGES.invalidPhone);
  const invalidVerify = await json("/api/otp/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: "0012345678", code: "123456" }) });
  assert.equal(invalidVerify.response.status, 400);
  assert.equal(invalidVerify.body.message, MESSAGES.invalidPhone);
  assert.equal(requested.body.code, "123456");
  const verified = await json("/api/otp/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone, code: "123456" }) });
  assert.equal(verified.response.status, 200);
  assert.equal((await json("/api/otp/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone, code: "123456" }) })).response.status, 401);

  const submitForm = (photos = [new Blob([uploadedBytes], { type: "image/jpeg" })]) => {
    const form = new FormData();
  for (const [key, value] of Object.entries({ phone, fullName: "أحمد محمد علي حسن", area: "وسط البلد", category: "Sanitation", issuePreset: ISSUE_PRESETS.Sanitation[0], description: "", discomfortScore: "3" })) form.set(key, value);
    photos.forEach((photo, index) => form.append("photos", photo, `before-${index + 1}.jpg`));
    return form;
  };
  const noPhoto = await json("/api/reports", { method: "POST", body: submitForm([]) });
  assert.equal(noPhoto.body.message, MESSAGES.missingPhoto);
  const invalidPhoto = await json("/api/reports", { method: "POST", body: submitForm([new Blob(["not an image"], { type: "image/jpeg" })]) });
  assert.equal(invalidPhoto.body.message, MESSAGES.invalidPhoto);
  assert.match(invalidPhoto.body.validationReason, /No supported JPEG, PNG, WebP, or GIF signature/);
  const sixthPhoto = await json("/api/reports", { method: "POST", body: submitForm(Array.from({ length: 6 }, () => new Blob([Buffer.from(jpeg().bytes)], { type: "image/jpeg" }))) });
  assert.equal(sixthPhoto.body.message, MESSAGES.tooManyPhotos);
  const created = await json("/api/reports", { method: "POST", body: submitForm() });
  assert.equal(created.response.status, 201);
  assert.equal(created.body.report.case_id, "REP-001");
  assert.match(created.body.report.photos[0].file_url, /^\/uploads\//);
  assert.deepEqual(await readFile(path.join(uploadDir, path.basename(created.body.report.photos[0].file_url))), uploadedBytes, "persisted multipart bytes match the bytes validated by the server");
  const areaList = await json("/api/reports?area=%D9%88%D8%B3%D8%B7%20%D8%A7%D9%84%D8%A8%D9%84%D8%AF");
  assert.equal(areaList.body[0].case_id, "REP-001");
  const selfConfirm = await json("/api/reports/REP-001/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone, area: "وسط البلد" }) });
  assert.equal(selfConfirm.response.status, 409);
  assert.equal(selfConfirm.body.message, "هذا بلاغك، لا يمكنك تأكيده.");
  const confirmerPhone = "0512345680";
  await json("/api/otp/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: confirmerPhone }) });
  await json("/api/otp/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: confirmerPhone, code: "123456" }) });
  const confirmed = await json("/api/reports/REP-001/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: confirmerPhone, area: "وسط البلد" }) });
  assert.equal(confirmed.body.report.confirmation_count, 1);
  const areaListForConfirmer = await json(`/api/reports?area=${encodeURIComponent("وسط البلد")}&phone=${confirmerPhone}`);
  assert.equal(areaListForConfirmer.body[0].already_confirmed, true);
  const repeated = await json("/api/reports/REP-001/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: confirmerPhone, area: "وسط البلد" }) });
  assert.equal(repeated.response.status, 409);
  assert.equal(repeated.body.ruleId, "R3");
  const wrongArea = await json("/api/reports/REP-001/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: phone, area: "حيّ النخيل" }) });
  assert.equal(wrongArea.response.status, 409);
  const own = await json(`/api/reports?phone=${phone}`);
  assert.equal(own.body.length, 1);
  const approved = await json("/api/reports/REP-001/approve", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  assert.equal(approved.response.status, 200);
  const lockedDelete = await json(`/api/reports/REP-001?phone=${phone}`, { method: "DELETE" });
  assert.equal(lockedDelete.response.status, 409);
  const noAfterPhoto = await json("/api/reports/REP-001/close", { method: "POST", body: new FormData() });
  assert.equal(noAfterPhoto.response.status, 409);
  const closeForm = new FormData();
  closeForm.set("clerkApproved", "true");
  closeForm.append("afterPhoto", new Blob([Buffer.from(jpeg().bytes)], { type: "image/jpeg" }), "after.jpg");
  const closed = await json("/api/reports/REP-001/close", { method: "POST", body: closeForm });
  assert.equal(closed.body.report.status, "Closed");
  const persisted = JSON.parse(await readFile(path.join(dataDir, "db.json"), "utf8"));
  assert.equal(persisted.reports[0].status, "Closed");
});
