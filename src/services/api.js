async function request(path, options = {}) {
  const response = await fetch(path, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (import.meta.env?.DEV && payload.validationReason) console.debug("[photo-validation]", payload.validationReason);
    const error = new Error(payload.message || "تعذّر الاتصال بالخدمة.");
    error.status = response.status;
    error.ruleId = payload.ruleId;
    throw error;
  }
  return payload;
}

function jsonOptions(method, body) {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

export const requestOtp = (phone) => request("/api/otp/request", jsonOptions("POST", { phone }));
export const verifyOtp = (phone, code) => request("/api/otp/verify", jsonOptions("POST", { phone, code }));

export function getReports({ area, phone, queue = false } = {}) {
  const query = new URLSearchParams();
  if (area) query.set("area", area);
  if (phone) query.set("phone", phone);
  if (queue) query.set("queue", "true");
  const suffix = query.size ? `?${query.toString()}` : "";
  return request(`/api/reports${suffix}`);
}

export const getOpenReports = (area, phone) => getReports({ area, phone });

export function createReport({ phone, fullName, area, category, issuePreset, description, score, photos }) {
  const form = new FormData();
  form.set("phone", phone);
  form.set("fullName", fullName);
  form.set("area", area);
  form.set("category", category);
  form.set("issuePreset", issuePreset);
  form.set("description", description ?? "");
  form.set("discomfortScore", String(score));
  for (const photo of photos ?? []) form.append("photos", photo.file ?? photo, photo.name || "photo");
  return request("/api/reports", { method: "POST", body: form });
}

export const confirmReport = (caseId, phone, area) => request(`/api/reports/${encodeURIComponent(caseId)}/confirm`, jsonOptions("POST", { phone, area }));

export function updateReport(caseId, phone, patch) {
  const form = new FormData();
  form.set("phone", phone);
  form.set("area", patch.area);
  form.set("category", patch.category);
  form.set("issuePreset", patch.issue_preset);
  form.set("description", patch.description ?? "");
  form.set("discomfortScore", String(patch.discomfort_score));
  form.set("keepPhotoIds", JSON.stringify((patch.photos ?? []).filter((photo) => photo.existing).map((photo) => photo.photo_id)));
  for (const photo of patch.photos ?? []) if (!photo.existing) form.append("photos", photo.file ?? photo, photo.name || "photo");
  return request(`/api/reports/${encodeURIComponent(caseId)}`, { method: "PATCH", body: form });
}

export const deleteReport = (caseId, phone) => request(`/api/reports/${encodeURIComponent(caseId)}`, jsonOptions("DELETE", { phone }));
export const approveReport = (caseId) => request(`/api/reports/${encodeURIComponent(caseId)}/approve`, jsonOptions("POST", {}));
export const createAccount = (phone) => request("/api/accounts", jsonOptions("POST", { phone }));

export function closeReport(caseId, afterPhoto, clerkApproved) {
  const form = new FormData();
  form.set("clerkApproved", String(Boolean(clerkApproved)));
  if (afterPhoto) form.append("afterPhoto", afterPhoto.file ?? afterPhoto, afterPhoto.name || "after-photo");
  return request(`/api/reports/${encodeURIComponent(caseId)}/close`, { method: "POST", body: form });
}
