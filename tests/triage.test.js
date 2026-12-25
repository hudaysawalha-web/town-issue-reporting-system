import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  ISSUE_PRESETS,
  MESSAGES,
  approveDispatch,
  classifyRequest,
  closeReport,
  computeSla,
  confirmReport,
  consumeSmsChallenge,
  createSmsChallenge,
  editReport,
  findOpenByArea,
  isValidImage,
  rankSuggestedQueue,
  submitReport,
  withdrawReport,
} from "../src/services/triage.js";
import { loadState, resetState, saveState } from "../src/store/storage.js";

const at = new Date("2026-12-25T10:00:00.000Z");
const jpeg = (name = "photo.jpg") => ({ name, type: "image/jpeg", bytes: [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0xff, 0xd9], preview: "data:image/jpeg;base64,/9j/2Q==" });
const png = () => ({ name: "photo.png", type: "image/png", bytes: [137, 80, 78, 71, 13, 10, 26, 10, 0, 0], preview: "data:image/png;base64,iVBORw0KGgo=" });
const webp = () => ({ name: "photo.webp", type: "image/webp", bytes: [...new TextEncoder().encode("RIFF"), 0, 0, 0, 0, ...new TextEncoder().encode("WEBP")], preview: "data:image/webp;base64,UklGRg==" });
const gif = () => ({ name: "photo.gif", type: "image/gif", bytes: [...new TextEncoder().encode("GIF89a"), 1, 0, 1, 0], preview: "data:image/gif;base64,R0lGODlh" });
const blank = () => ({ counter: 0, reports: [], confirmations: [], blockedLogs: [], accountPhones: [] });
const base = (overrides = {}) => ({ verified: true, phone: "0000000000", area: "وسط البلد", category: "Sanitation", issuePreset: ISSUE_PRESETS.Sanitation[0], score: 3, description: "", photos: [jpeg()], ...overrides });

test("T001 AC1: clean live state starts empty and a valid report receives CASE-001", async () => {
  const originalStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
  try {
    const initial = loadState();
    assert.deepEqual(initial.reports, []);
    const result = await submitReport(base(), initial, at);
    assert.equal(result.ok, true);
    assert.equal(result.report.case_id, "CASE-001");
    assert.equal(result.report.issue_preset, ISSUE_PRESETS.Sanitation[0]);
    assert.equal(result.report.status, "Suggested Triage");
    saveState(initial);
    assert.equal(loadState().reports.length, 1);
    assert.deepEqual(resetState().reports, []);
  } finally {
    if (originalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = originalStorage;
  }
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
      { case_id: "CASE-001", area: "وسط البلد", status: "Suggested Triage", discomfort_score: 2, confirmation_count: 0, sla_alert_at: "2026-12-26T00:00:00.000Z", photos: [{ stage: "before", file_url: jpeg().preview }] },
      { case_id: "CASE-002", area: "وسط البلد", status: "Suggested Triage", discomfort_score: 2, confirmation_count: 1, sla_alert_at: "2026-12-27T00:00:00.000Z", photos: [{ stage: "before", file_url: jpeg().preview }] },
    ],
  };
  assert.equal(findOpenByArea(state.reports, "وسط البلد")[0].case_id, "CASE-002");
  const result = confirmReport("CASE-001", "0000000000", true, state, at);
  assert.equal(result.ok, true);
  assert.equal(result.report.confirmation_count, 1);
  assert.equal(result.report.photos.length, 1);
  assert.equal(result.report.queue_rank, 1);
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

test("T007 AC5: life-safety text is classified, blocked and logged as R5", async () => {
  const state = blank();
  const result = await submitReport(base({ description: "downed live power line" }), state, at);
  assert.equal(classifyRequest({ description: "downed live power line" }), "lifeSafety");
  assert.equal(classifyRequest({ description: "عمود كهرباء ساقط" }), "lifeSafety");
  assert.equal(result.ok, false);
  assert.equal(result.message, MESSAGES.lifeSafety);
  assert.equal(state.blockedLogs[0].rule_id, "R5");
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
  assert.equal(blockedEdit.ruleId, "R5");
  assert.equal(state.blockedLogs.at(-1).rule_id, "R5");
  const updated = editReport(created.report.case_id, {
    area: "حيّ النخيل",
    category: "Electricity",
    issue_preset: ISSUE_PRESETS.Electricity[0],
    description: "وصف معدّل",
    discomfort_score: 5,
    photos: [{ photo_id: "CASE-001-EDIT-P1", case_id: "CASE-001", stage: "before", file_url: png().preview }],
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
  assert.match(html, /lang="ar"\s+dir="rtl"/);
  assert.match(app, /dir="rtl"/);
  assert.match(app, /الخطوة \{STEP_NUMBERS\[step\]\} من ٣/);
  assert.doesNotMatch(app, /٣–٤ س|٣٦–٧٢ س|٥–٧ أيام/);
  assert.doesNotMatch(app, /★|☆/);
  assert.doesNotMatch(app, /هل الحالة خارج نطاق البلاغات أو تهدد السلامة/);
  assert.match(app, /بلاغاتي/);
  assert.match(app, /issuePreset/);
});

test("T013 AC10: closure requires clerk approval and an after photo (ADR-001)", () => {
  const state = { ...blank(), reports: [{ case_id: "CASE-001", status: "Clerk Approved", photos: [] }] };
  assert.equal(closeReport("CASE-001", null, true, state).ok, false);
  assert.equal(closeReport("CASE-001", { url: "demo:after" }, false, state).ok, false);
  assert.equal(closeReport("CASE-001", { url: "demo:after" }, true, state).ok, true);
  assert.equal(state.reports[0].status, "Closed");
});

test("T014 AC1: SMS code is fresh, expires after two minutes and is single-use", () => {
  const first = createSmsChallenge("0000000000", 1000, 12345);
  const second = createSmsChallenge("0000000000", 1000, 54321);
  assert.equal(first.challenge.code, "012345");
  assert.equal(second.challenge.code, "054321");
  assert.notEqual(first.challenge.code, second.challenge.code);
  const verified = consumeSmsChallenge(first.challenge, "0000000000", "012345", 1001);
  assert.equal(verified.ok, true);
  assert.equal(consumeSmsChallenge(verified.challenge, "0000000000", "012345", 1002).ok, false);
  assert.equal(consumeSmsChallenge(second.challenge, "0000000000", "054321", 121000).ok, false);
});

test("T015 AC2: issue preset is required and must belong to the selected R1 category", async () => {
  const missing = await submitReport(base({ issuePreset: "" }), blank(), at);
  const wrongCategory = await submitReport(base({ category: "Electricity", issuePreset: ISSUE_PRESETS.Sanitation[0] }), blank(), at);
  assert.equal(missing.message, MESSAGES.missingPreset);
  assert.equal(wrongCategory.message, MESSAGES.missingPreset);
});

test("T016 AC2: JPEG, PNG, WEBP and GIF signatures are accepted; mismatched and corrupt content is rejected", async () => {
  assert.equal(await isValidImage(jpeg()), true);
  assert.equal(await isValidImage(png()), true);
  assert.equal(await isValidImage(webp()), true);
  assert.equal(await isValidImage(gif()), true);
  assert.equal(await isValidImage({ ...jpeg(), type: "application/octet-stream" }), true);
  assert.equal(await isValidImage({ ...png(), type: "image/jpeg" }), false);
  assert.equal(await isValidImage({ ...gif(), bytes: [...new TextEncoder().encode("not a gif")] }), false);
});

test("T017 AC3: queue ranking uses priority and confirmations while case IDs remain sequential", async () => {
  const state = blank();
  await submitReport(base({ score: 2 }), state, at);
  await submitReport(base({ score: 4 }), state, new Date(at.getTime() + 1000));
  assert.equal(state.reports.find((report) => report.case_id === "CASE-001").queue_rank, 2);
  assert.equal(state.reports.find((report) => report.case_id === "CASE-002").queue_rank, 1);
  assert.deepEqual(rankSuggestedQueue(state.reports).map((report) => report.case_id), ["CASE-002", "CASE-001"]);
});
