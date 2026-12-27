import crypto from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import multer from "multer";
import {
  MESSAGES,
  approveDispatch,
  closeReport,
  confirmReport,
  consumeSmsChallenge,
  createSmsChallenge,
  editReport,
  findOpenByArea,
  isValidPhone,
  normalizePhone,
  rankSuggestedQueue,
  submitReport,
  validateImage,
  withdrawReport,
} from "../src/services/triage.js";
import { createStorage } from "./storage.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const storage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 5 },
});

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: "image/jpeg", extension: "jpg" };
  if (buffer.length >= 8 && Buffer.from(buffer.subarray(0, 8)).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { mime: "image/png", extension: "png" };
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return { mime: "image/webp", extension: "webp" };
  if (buffer.length >= 10 && ["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6))) return { mime: "image/gif", extension: "gif" };
  return null;
}

function publicReport(report, { includeRank = false } = {}) {
  const safe = {
    case_id: report.case_id,
    area: report.area,
    category: report.category,
    issue_preset: report.issue_preset,
    discomfort_score: report.discomfort_score,
    description: report.description,
    status: report.status,
    confirmation_count: report.confirmation_count ?? 0,
    photos: (report.photos ?? []).map((photo) => ({
      photo_id: photo.photo_id,
      case_id: photo.case_id,
      stage: photo.stage,
      file_url: photo.file_url,
    })),
    created_at: report.created_at,
  };
  if (includeRank && Number.isInteger(report.queue_rank)) safe.queue_rank = report.queue_rank;
  return safe;
}

function sendFailure(response, result, status = 400) {
  if (result.validationReason && process.env.NODE_ENV !== "production") console.debug("[photo-validation]", result.validationReason);
  response.status(status).json({
    message: result.message,
    ...(result.ruleId ? { ruleId: result.ruleId } : {}),
    ...(result.validationReason && process.env.NODE_ENV !== "production" ? { validationReason: result.validationReason } : {}),
  });
}

export function createApp({ dataDir = path.join(here, "data"), uploadDir = path.join(here, "uploads"), store, randomInt = crypto.randomInt } = {}) {
  const app = express();
  const db = store ?? createStorage({ dataDir, uploadDir });
  const otpChallenges = new Map();
  const verifiedPhones = new Set();
  const uploadPath = db.uploadDir ?? uploadDir;
  let verifiedPhonesLoaded = false;

  app.locals.storage = db;
  app.locals.verifiedPhones = verifiedPhones;
  app.use(express.json({ limit: "256kb" }));
  app.use(async (_request, _response, next) => {
    try {
      await db.initialize();
      if (!verifiedPhonesLoaded) {
        const state = await db.read();
        for (const phone of state.verifiedPhones ?? []) if (isValidPhone(phone)) verifiedPhones.add(normalizePhone(phone));
        verifiedPhonesLoaded = true;
      }
      next();
    } catch (error) { next(error); }
  });
  app.use("/uploads", express.static(uploadPath, { fallthrough: false, maxAge: "1h" }));

  app.post("/api/otp/request", async (request, response, next) => {
    const phone = normalizePhone(request.body?.phone);
    const generated = createSmsChallenge(phone, Date.now(), randomInt(0, 1_000_000));
    if (!generated.ok) return sendFailure(response, generated, 400);
    otpChallenges.set(phone, generated.challenge);
    verifiedPhones.delete(phone);
    try {
      await db.mutate((state) => {
        state.verifiedPhones = (state.verifiedPhones ?? []).filter((verifiedPhone) => normalizePhone(verifiedPhone) !== phone);
      });
      return response.status(200).json({ ok: true, code: generated.challenge.code, expiresAt: generated.challenge.expiresAt, expiresInSeconds: 120 });
    } catch (error) { return next(error); }
  });

  app.post("/api/otp/verify", async (request, response, next) => {
    const phone = normalizePhone(request.body?.phone);
    if (!isValidPhone(phone)) return response.status(400).json({ message: MESSAGES.invalidPhone });
    const challenge = otpChallenges.get(phone);
    const result = consumeSmsChallenge(challenge, phone, request.body?.code);
    if (!result.ok) {
      if (challenge && Date.now() >= challenge.expiresAt) otpChallenges.delete(phone);
      return response.status(401).json({ message: "الرمز غير صحيح أو انتهت صلاحيته." });
    }
    otpChallenges.delete(phone);
    try {
      const state = await db.mutate((current) => {
        current.verifiedPhones ??= [];
        if (!current.verifiedPhones.includes(phone)) current.verifiedPhones.push(phone);
        return { verifiedAccount: current.accountPhones?.includes(phone) ?? false };
      });
      verifiedPhones.add(phone);
      return response.json({ ok: true, message: MESSAGES.verified, verifiedAccount: state.verifiedAccount });
    } catch (error) { return next(error); }
  });

  app.post("/api/accounts", async (request, response, next) => {
    try {
      const phone = normalizePhone(request.body?.phone);
      if (!verifiedPhones.has(phone)) return response.status(401).json({ message: "تحقق من رقم الهاتف أولاً لإنشاء حساب اختياري." });
      const result = await db.mutate((state) => {
        state.accountPhones ??= [];
        if (!state.accountPhones.includes(phone)) state.accountPhones.push(phone);
        return { ok: true };
      });
      return response.status(201).json(result);
    } catch (error) { return next(error); }
  });

  app.get("/api/reports", async (request, response, next) => {
    try {
      const state = await db.read();
      const phone = request.query.phone ? normalizePhone(request.query.phone) : "";
      const area = String(request.query.area ?? "").trim();
      const verifiedPhone = phone && verifiedPhones.has(phone) ? phone : "";
      if (phone && !area && !verifiedPhone) return response.status(401).json({ message: "يرجى التحقق من رقم الهاتف أولاً." });
      if (phone && !area) return response.json(state.reports.filter((report) => normalizePhone(report.phone_number) === phone).map((report) => publicReport(report)));
      if (request.query.queue === "true") {
        return response.json(rankSuggestedQueue(state.reports).filter((report) => report.status === "Suggested Triage").map((report) => publicReport(report, { includeRank: true })));
      }
      const open = area ? findOpenByArea(state.reports, area) : rankSuggestedQueue(state.reports).filter((report) => report.status !== "Closed" && report.status !== "Withdrawn");
      return response.json(open.map((report) => ({
        ...publicReport(report),
        already_confirmed: Boolean(verifiedPhone && (state.confirmations ?? []).some((confirmation) => confirmation.case_id === report.case_id && normalizePhone(confirmation.phone_number) === verifiedPhone)),
        photos: (report.photos ?? []).filter((photo) => photo.stage === "before").map((photo) => ({ photo_id: photo.photo_id, case_id: photo.case_id, stage: photo.stage, file_url: photo.file_url })),
      })));
    } catch (error) { return next(error); }
  });

  app.post("/api/reports", storage.array("photos", 5), async (request, response, next) => {
    try {
      const phone = normalizePhone(request.body?.phone);
      if (!verifiedPhones.has(phone)) return response.status(401).json({ message: "يرجى التحقق من رقم الهاتف أولاً." });
      const files = request.files ?? [];
      if (files.length === 0) return sendFailure(response, { message: MESSAGES.missingPhoto, validationReason: "No photo parts received in multipart/form-data." });
      for (const file of files) {
        const validation = await validateImage({ type: file.mimetype, bytes: file.buffer });
        if (!validation.valid) return sendFailure(response, { message: MESSAGES.invalidPhoto, validationReason: `Multipart file ${file.originalname}: ${validation.reason}` });
      }

      const outcome = await db.mutate(async (state) => {
        const nextCaseId = `REP-${String(Number(state.counter || 0) + 1).padStart(3, "0")}`;
        const names = files.map((file, index) => {
          const kind = detectImageType(file.buffer);
          return { kind, name: `${nextCaseId}-${index + 1}-${crypto.randomUUID()}.${kind.extension}` };
        });
        const result = await submitReport({
          phone,
          fullName: String(request.body?.fullName ?? "").trim(),
          verified: true,
          area: String(request.body?.area ?? "").trim(),
          category: request.body?.category,
          issuePreset: request.body?.issuePreset,
          description: request.body?.description ?? "",
          score: Number(request.body?.discomfortScore ?? request.body?.score),
          photos: files.map((file, index) => ({ type: file.mimetype, bytes: file.buffer, url: `/uploads/${names[index]?.name ?? ""}` })),
        }, state);
        if (!result.ok) return result;
        await Promise.all(files.map((file, index) => writeFile(path.join(uploadPath, names[index].name), file.buffer, { mode: 0o600 })));
        return { ...result, report: publicReport(result.report) };
      });
      if (!outcome.ok) return sendFailure(response, outcome, 400);
      return response.status(201).json(outcome);
    } catch (error) { return next(error); }
  });

  app.post("/api/reports/:id/confirm", async (request, response, next) => {
    try {
      const phone = normalizePhone(request.body?.phone);
      if (!verifiedPhones.has(phone)) return response.status(401).json({ message: "يرجى التحقق من رقم الهاتف أولاً." });
      const result = await db.mutate((state) => confirmReport(request.params.id, phone, true, state, request.body?.area));
      if (!result.ok) return sendFailure(response, result, result.ruleId === "R3" ? 409 : 404);
      return response.json({ ...result, report: publicReport(result.report) });
    } catch (error) { return next(error); }
  });

  app.patch("/api/reports/:id", storage.array("photos", 5), async (request, response, next) => {
    try {
      const phone = normalizePhone(request.body?.phone);
      if (!verifiedPhones.has(phone)) return response.status(401).json({ message: "يرجى التحقق من رقم الهاتف أولاً." });
      const files = request.files ?? [];
      for (const file of files) {
        const validation = await validateImage({ type: file.mimetype, bytes: file.buffer });
        if (!validation.valid) return sendFailure(response, { message: MESSAGES.invalidPhoto, validationReason: `Multipart file ${file.originalname}: ${validation.reason}` });
      }
      const result = await db.mutate(async (state) => {
        const report = state.reports.find((item) => item.case_id === request.params.id && item.phone_number === phone);
        if (!report) return { ok: false, message: "لم يتم العثور على البلاغ.", statusCode: 404 };
        let keepIds = [];
        try { keepIds = JSON.parse(request.body?.keepPhotoIds ?? "[]"); } catch { return { ok: false, message: MESSAGES.invalidPhoto }; }
        const photos = (report.photos ?? []).filter((photo) => keepIds.includes(photo.photo_id));
        const maxExisting = 5 - photos.length;
        if (files.length > maxExisting) return { ok: false, message: MESSAGES.tooManyPhotos };
        const extraPhotos = files.map((file, index) => {
          const kind = detectImageType(file.buffer);
          const name = `${report.case_id}-${Date.now()}-${index + 1}-${crypto.randomUUID()}.${kind.extension}`;
          return { file, name, photo: { photo_id: `${report.case_id}-EDIT-${crypto.randomUUID()}`, case_id: report.case_id, stage: "before", file_url: `/uploads/${name}` } };
        });
        const patch = {
          area: String(request.body?.area ?? report.area).trim(),
          category: request.body?.category ?? report.category,
          issue_preset: request.body?.issuePreset ?? report.issue_preset,
          description: request.body?.description ?? report.description,
          discomfort_score: Number(request.body?.discomfortScore ?? report.discomfort_score),
          photos: [...photos, ...extraPhotos.map(({ photo }) => photo)],
        };
        if (patch.photos.length === 0) return { ok: false, message: MESSAGES.missingPhoto, validationReason: "No retained or uploaded photo parts remain after editing." };
        if (patch.photos.length > 5) return { ok: false, message: MESSAGES.tooManyPhotos, validationReason: `Edit contains ${patch.photos.length} photos; maximum is five.` };
        const edited = editReport(report.case_id, patch, state);
        if (!edited.ok) return edited;
        await Promise.all(extraPhotos.map(({ file, name }) => writeFile(path.join(uploadPath, name), file.buffer, { mode: 0o600 })));
        return { ok: true, report: publicReport(edited.report) };
      });
      if (!result.ok) return sendFailure(response, result, result.statusCode ?? 400);
      return response.json(result);
    } catch (error) { return next(error); }
  });

  app.delete("/api/reports/:id", async (request, response, next) => {
    try {
      const phone = normalizePhone(request.body?.phone ?? request.query.phone);
      if (!verifiedPhones.has(phone)) return response.status(401).json({ message: "يرجى التحقق من رقم الهاتف أولاً." });
      const result = await db.mutate((state) => {
        const report = state.reports.find((item) => item.case_id === request.params.id && item.phone_number === phone);
        if (!report) return { ok: false, message: "لم يتم العثور على البلاغ." };
        return withdrawReport(request.params.id, state);
      });
      if (!result.ok) return sendFailure(response, result, 409);
      return response.json({ ok: true, message: "تم سحب البلاغ.", report: publicReport(result.report) });
    } catch (error) { return next(error); }
  });

  app.post("/api/reports/:id/approve", async (request, response, next) => {
    try {
      const result = await db.mutate((state) => approveDispatch(request.params.id, state));
      if (!result.ok) return sendFailure(response, result, 409);
      return response.json({ ok: true, report: publicReport(result.report) });
    } catch (error) { return next(error); }
  });

  app.post("/api/reports/:id/close", storage.single("afterPhoto"), async (request, response, next) => {
    try {
      const file = request.file;
      if (file) {
        const validation = await validateImage({ type: file.mimetype, bytes: file.buffer });
        if (!validation.valid) return sendFailure(response, { message: MESSAGES.invalidPhoto, validationReason: `Multipart file ${file.originalname}: ${validation.reason}` });
      }
      const result = await db.mutate(async (state) => {
        const clerkApproved = request.body?.clerkApproved === "true" || request.body?.clerkApproved === true;
        const name = file ? `${request.params.id}-after-${crypto.randomUUID()}.${detectImageType(file.buffer).extension}` : "";
        const closed = closeReport(request.params.id, file ? { url: `/uploads/${name}` } : null, clerkApproved, state);
        if (!closed.ok) return closed;
        if (file) await writeFile(path.join(uploadPath, name), file.buffer, { mode: 0o600 });
        return { ok: true, report: publicReport(closed.report) };
      });
      if (!result.ok) return sendFailure(response, result, 409);
      return response.json(result);
    } catch (error) { return next(error); }
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE" ? MESSAGES.tooManyPhotos : MESSAGES.invalidPhoto;
      const validationReason = error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE"
        ? "Multer rejected multipart upload because it contained more than five photo parts."
        : `Multer rejected multipart upload: ${error.code}.`;
      return sendFailure(response, { message, validationReason });
    }
    if (error.status === 404) return response.status(404).json({ message: "الملف غير موجود." });
    console.error("Local API error:", error.message);
    return response.status(500).json({ message: "تعذّر إكمال الطلب. حاول مرة أخرى." });
  });

  return app;
}

export function startServer() {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  return app.listen(port, "127.0.0.1", () => console.log(`Town issue API listening on http://127.0.0.1:${port}`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer();
