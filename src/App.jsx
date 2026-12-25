import React, { useEffect, useMemo, useState } from "react";
import { ISSUE_PRESETS, MESSAGES, isValidPhone, normalizePhone, validateImage } from "./services/triage.js";
import { approveReport, confirmReport, createReport, deleteReport, getReports, requestOtp, updateReport, verifyOtp } from "./services/api.js";

const CATEGORY_LABELS = {
  Sanitation: "النظافة العامة",
  Electricity: "الإنارة والكهرباء",
  "General Maintenance": "الصيانة العامة",
};
const SCORE_LABELS = {
  1: "أثر بصري بسيط لا يعيق الاستخدام",
  2: "إزعاج واضح لكنه محدود",
  3: "إزعاج متكرر يحتاج معالجة",
  4: "عطل يؤثر على الحركة أو الاستخدام",
  5: "عطل أو انسداد شديد يؤثر على الشارع",
};
const STEP_NUMBERS = { 1: "١", 2: "٢", 3: "٣" };

function App() {
  const [areaReports, setAreaReports] = useState([]);
  const [citizenReports, setCitizenReports] = useState([]);
  const [queue, setQueue] = useState([]);
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("");
  const [smsCode, setSmsCode] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [verified, setVerified] = useState(false);
  const [smsNow, setSmsNow] = useState(Date.now());
  const [area, setArea] = useState("");
  const [category, setCategory] = useState("Sanitation");
  const [issuePreset, setIssuePreset] = useState("");
  const [description, setDescription] = useState("");
  const [score, setScore] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("info");
  const [myReportsOpen, setMyReportsOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  useEffect(() => {
    let mounted = true;
    getReports({ queue: true }).then((result) => { if (mounted) setQueue(result); }).catch(() => { if (mounted) announce("تعذّر الاتصال بالخدمة المحلية.", "error"); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    let mounted = true;
    if (step !== 2 || !verified || !area.trim()) {
      setAreaReports([]);
      return () => { mounted = false; };
    }
    getReports({ area: area.trim() }).then((result) => { if (mounted) setAreaReports(result); }).catch((error) => { if (mounted) announce(error.message, "error"); });
    return () => { mounted = false; };
  }, [area, step, verified]);
  useEffect(() => {
    if (!challenge || challenge.used) return undefined;
    const timer = window.setInterval(() => setSmsNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  const matching = useMemo(() => areaReports, [areaReports]);
  const secondsLeft = challenge ? Math.max(0, Math.ceil((challenge.expiresAt - smsNow) / 1000)) : 0;
  const selectedCategoryPresets = ISSUE_PRESETS[category] ?? [];

  const announce = (text, type = "info") => {
    setNotice(text);
    setNoticeType(type);
  };

  async function refreshQueue() {
    setQueue(await getReports({ queue: true }));
  }

  async function refreshCitizenReports() {
    if (!verified || !phone) { setCitizenReports([]); return; }
    setCitizenReports(await getReports({ phone }));
  }

  async function requestCode(event) {
    event.preventDefault();
    if (!isValidPhone(phone)) { announce(MESSAGES.invalidPhone, "error"); return; }
    setVerified(false);
    setSmsCode("");
    setCitizenReports([]);
    try {
      const result = await requestOtp(phone);
      const nextChallenge = { phone, code: result.code, expiresAt: result.expiresAt, used: false };
      setChallenge(nextChallenge);
      setSmsNow(Date.now());
      announce("أُرسلت رسالة نصية تجريبية إلى الرقم المدخل.", "info");
    } catch (error) {
      setChallenge(null);
      announce(error.message, "error");
    }
  }

  async function verifyCode(event) {
    event.preventDefault();
    if (!isValidPhone(phone)) { announce(MESSAGES.invalidPhone, "error"); return; }
    try {
      const result = await verifyOtp(phone, smsCode);
      setChallenge((current) => current ? { ...current, used: true } : current);
      setVerified(true);
      setStep(2);
      announce(result.message || MESSAGES.verified, "success");
      await Promise.all([getReports({ phone }).then(setCitizenReports), refreshQueue()]);
    } catch (error) {
      const expired = challenge && Date.now() >= challenge.expiresAt;
      announce(expired ? "انتهت صلاحية الرمز. اطلب رمزاً جديداً." : error.message, "error");
      if (expired) setChallenge(null);
    }
  }

  async function addFiles(fileList, current, setCurrent) {
    const next = [...current];
    for (const file of fileList) {
      if (next.length >= 5) {
        logPhotoValidationFailure("Upload blocked: a sixth photo was selected.");
        setCurrent(next);
        announce(MESSAGES.tooManyPhotos, "error");
        return;
      }
      const validation = await validateImage(file);
      if (!validation.valid) {
        logPhotoValidationFailure(validation);
        setCurrent(next);
        announce(MESSAGES.invalidPhoto, "error");
        return;
      }
      const preview = URL.createObjectURL(file);
      next.push({ file, name: file.name, type: file.type, preview, existing: false });
    }
    setCurrent(next);
    announce("");
  }

  async function submit(event) {
    event.preventDefault();
    if (photos.length === 0) { logPhotoValidationFailure("Submission blocked: no photos selected."); announce(MESSAGES.missingPhoto, "error"); return; }
    if (photos.length > 5) { logPhotoValidationFailure("Submission blocked: more than five photos selected."); announce(MESSAGES.tooManyPhotos, "error"); return; }
    if (score === null) { announce("يرجى اختيار درجة الانزعاج من 1 إلى 5.", "error"); return; }
    try {
      const result = await createReport({ phone, area: area.trim(), category, issuePreset, description, score, photos });
      announce(result.message, "success");
      setPhotos([]);
      setDescription("");
      setIssuePreset("");
      await Promise.all([refreshCitizenReports(), refreshQueue()]);
      setStep(2);
    } catch (error) {
      announce(error.message, "error");
    }
  }

  async function confirm(caseId) {
    try {
      const result = await confirmReport(caseId, phone);
      announce(result.message, "success");
      await Promise.all([refreshCitizenReports(), refreshQueue()]);
      setAreaReports(await getReports({ area: area.trim() }));
    } catch (error) {
      announce(error.message, "error");
    }
  }

  function openEdit(report) {
    if (report.status !== "Suggested Triage") return;
    setEditingId(report.case_id);
    setEditForm({
      area: report.area,
      category: report.category,
      issuePreset: report.issue_preset ?? "",
      description: report.description ?? "",
      score: String(report.discomfort_score),
      photos: (report.photos ?? []).map((photo, index) => ({
        name: `صورة ${index + 1}`,
        type: photo.file_url?.startsWith("data:image/png") ? "image/png" : photo.file_url?.startsWith("data:image/webp") ? "image/webp" : photo.file_url?.startsWith("data:image/gif") ? "image/gif" : "image/jpeg",
        preview: photo.file_url,
        photo_id: photo.photo_id,
        stage: photo.stage,
        existing: true,
      })),
    });
  }

  async function saveEdit(event) {
    event.preventDefault();
    if (!editForm) return;
    if (!editForm.area.trim()) { announce("يرجى اختيار المنطقة.", "error"); return; }
    if (!ISSUE_PRESETS[editForm.category]?.includes(editForm.issuePreset)) { announce(MESSAGES.missingPreset, "error"); return; }
    if (editForm.photos.length === 0) { announce(MESSAGES.missingPhoto, "error"); return; }
    if (editForm.photos.length > 5) { logPhotoValidationFailure("Upload blocked: more than five photos were selected."); announce(MESSAGES.tooManyPhotos, "error"); return; }
    for (const photo of editForm.photos) {
      if (!photo.existing) {
        const validation = await validateImage(photo);
        if (!validation.valid) { logPhotoValidationFailure(validation.reason); announce(MESSAGES.invalidPhoto, "error"); return; }
      }
    }
    try {
      await updateReport(editingId, phone, {
        area: editForm.area.trim(),
        category: editForm.category,
        issue_preset: editForm.issuePreset,
        description: editForm.description,
        discomfort_score: Number(editForm.score),
        photos: editForm.photos,
      });
      setEditingId(null);
      setEditForm(null);
      announce("تم حفظ التعديل.", "success");
      await Promise.all([refreshCitizenReports(), refreshQueue(), area ? getReports({ area: area.trim() }).then(setAreaReports) : Promise.resolve()]);
    } catch (error) {
      announce(error.message, "error");
    }
  }

  async function withdraw(caseId) {
    try {
      await deleteReport(caseId, phone);
      setEditingId(null);
      setEditForm(null);
      announce("تم سحب البلاغ.", "success");
      await Promise.all([refreshCitizenReports(), refreshQueue(), area ? getReports({ area: area.trim() }).then(setAreaReports) : Promise.resolve()]);
    } catch (error) {
      announce(error.message, "error");
    }
  }

  async function approve(caseId) {
    try {
      await approveReport(caseId);
      announce("اعتمد موظف البلدية إرسال المهمة. أصبح التعديل والسحب مقفلين.", "success");
      await Promise.all([refreshCitizenReports(), refreshQueue()]);
      if (area.trim()) setAreaReports(await getReports({ area: area.trim() }));
    } catch (error) {
      announce(error.message, "error");
    }
  }

  return <div className="page-shell min-h-screen" dir="rtl">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="الرئيسية"><span className="brand-mark">ب</span><span><b>بلدي</b><small>خدمات الحي اليومية</small></span></a>
      <div className="nav-location"><Icon name="pin"/><span>{area || "اختر منطقتك"}</span></div>
      <nav className="quick-links" aria-label="روابط سريعة"><a href="#wizard"><Icon name="add"/>بلاغ جديد</a><a href="#area-step" onClick={(event) => { event.preventDefault(); if (verified) setStep(2); else { setStep(1); announce("تحقق من رقم الهاتف أولاً.", "error"); } }}><Icon name="confirm"/>تأكيد بلاغ</a></nav>
    </header>

    <main id="top">
      <section className="hero">
        <div className="hero-copy"><p className="eyebrow">نسمع الحي ونتابع الحل</p><h1>خلّي مشكلة الحي<br/><em>توصل لمكانها.</em></h1><p className="hero-sub">بلّغ عن مشكلة يومية، أو أكّد بلاغاً مفتوحاً في منطقتك. موظفو البلدية يراجعون كل مهمة قبل إرسالها.</p><div className="hero-actions"><a className="button button-primary" href="#wizard"><Icon name="add"/>إرسال بلاغ</a><button className="button button-outline" onClick={() => setMyReportsOpen(true)}><Icon name="case"/>بلاغاتي <span className="count-pill">{citizenReports.length}</span></button></div></div>
        <div className="hero-art" aria-hidden="true"><div className="sun"/><div className="skyline skyline-back"><i/><i/><i/><i/></div><div className="skyline skyline-front"><i/><i/><i/></div><div className="street"/><div className="hero-note"><span className="note-icon"><Icon name="check"/></span><span><b>كل بلاغ له متابعة</b><small>والإغلاق يحتاج إثباتاً ومراجعة</small></span></div></div>
      </section>

      <section className="wizard-card" id="wizard">
        <div className="wizard-heading"><div><p className="eyebrow">خطوة بخطوة</p><h2>{step === 1 ? "تحقق من رقم الهاتف" : step === 2 ? "اختر المنطقة وراجع البلاغات" : "أضف تفاصيل المشكلة"}</h2></div><span className="step-tag">الخطوة {STEP_NUMBERS[step]} من ٣</span></div>
        <div className="wizard-progress" aria-label={`الخطوة ${STEP_NUMBERS[step]} من ٣`}>{[1, 2, 3].map((number) => <i key={number} className={number <= step ? "active" : ""}/>)}</div>

        {step === 1 && <section className="wizard-step">
          <p className="step-copy">استخدم رقم هاتف للتحقق ومتابعة بلاغاتك.</p>
          <form className="verify-row" onSubmit={requestCode}>
            <label className="field"><span>رقم الهاتف</span><input dir="ltr" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => { setPhone(normalizePhone(event.target.value)); setVerified(false); setChallenge(null); }} placeholder="05XXXXXXXX" pattern="05[0-9]{8}" title={MESSAGES.invalidPhone}/></label>
            <button className="button button-primary"><Icon name="send"/>التحقق من الرقم</button>
          </form>
          {challenge && !verified && <div className="sms-banner" role="status"><span className="sms-icon"><Icon name="message"/></span><div><b>رسالة نصية تجريبية</b><small>أدخل الرمز التالي للتحقق من الرقم. تنتهي صلاحيته خلال {secondsLeft} ثانية.</small></div><strong dir="ltr">{challenge.code}</strong></div>}
          {challenge && !verified && <form className="code-row" onSubmit={verifyCode}><label className="field"><span>رمز التحقق</span><input dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={smsCode} onChange={(event) => setSmsCode(event.target.value.replace(/\D/g, ""))} placeholder="٦ أرقام"/></label><button className="button button-dark"><Icon name="check"/>تأكيد الرمز</button></form>}
        </section>}

        {step === 2 && <section className="wizard-step" id="area-step">
          <p className="step-copy">اختر منطقتك لعرض البلاغات المفتوحة التي يمكن تأكيدها.</p>
          <div className="area-row"><label className="field"><span>المنطقة</span><input list="areas" value={area} onChange={(event) => setArea(event.target.value)} placeholder="اكتب اسم المنطقة"/><datalist id="areas"><option value="وسط البلد"/><option value="حيّ النخيل"/><option value="حيّ الزيتون"/></datalist></label><span className="area-count"><Icon name="pin"/>{matching.length} بلاغ مفتوح</span></div>
          {matching.length > 0 ? <div className="open-reports"><div className="section-line"><h3>بلاغات مفتوحة في {area}</h3><span>يمكنك التأكيد من دون صورة جديدة</span></div>{matching.map((report) => <article className="open-report" key={report.case_id}><img src={report.photos[0]?.file_url} alt="صورة البلاغ"/><div className="open-report-info"><div className="report-topline"><b>{report.case_id}</b><Status status={report.status}/></div><strong>{CATEGORY_LABELS[report.category]} · {report.issue_preset}</strong>{report.description && <p>{report.description}</p>}<small>{report.confirmation_count ?? 0} تأكيدات</small></div><button className="button button-outline" onClick={() => confirm(report.case_id)}><Icon name="confirm"/>أكّد البلاغ</button></article>)}</div> : <div className="empty-area"><span><Icon name="search"/></span><b>لا توجد بلاغات مفتوحة في هذه المنطقة</b><small>يمكنك المتابعة لإرسال بلاغ جديد.</small></div>}
          <div className="wizard-actions"><button className="button button-quiet" onClick={() => setStep(1)}><Icon name="back"/>الخطوة السابقة</button><button className="button button-primary" onClick={() => { if (!area.trim()) announce("يرجى اختيار المنطقة.", "error"); else { announce(""); setStep(3); } }}>متابعة إلى تفاصيل البلاغ<Icon name="next"/></button></div>
        </section>}

        {step === 3 && <section className="wizard-step">
          <form className="report-form" onSubmit={submit}>
            <div className="section-line"><h3>ما المشكلة؟</h3><span>اختر نوعاً ووصفاً من القائمة</span></div>
            <div className="category-grid">{Object.entries(CATEGORY_LABELS).map(([value, label]) => <button type="button" key={value} onClick={() => { setCategory(value); setIssuePreset(""); }} className={category === value ? "category-card chosen" : "category-card"}><span className="category-icon"><Icon name={value === "Sanitation" ? "sanitation" : value === "Electricity" ? "electricity" : "maintenance"}/></span><span>{label}</span>{category === value && <i><Icon name="check"/></i>}</button>)}</div>
            <div className="field-row"><label className="field"><span>وصف المشكلة من القائمة</span><select value={issuePreset} onChange={(event) => setIssuePreset(event.target.value)}><option value="">اختر وصف المشكلة</option>{selectedCategoryPresets.map((preset) => <option key={preset} value={preset}>{preset}</option>)}</select></label><label className="field"><span>تفاصيل إضافية <small>اختياري</small></span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="اكتب تفاصيل إضافية إن وجدت"/></label></div>
            <div className="section-line section-next"><h3>درجة الانزعاج</h3><span>اختر المستوى الأقرب للحالة</span></div>
            <div className="score-grid">{Object.entries(SCORE_LABELS).map(([value, label]) => <label className={score === value ? "score-option selected" : "score-option"} key={value}><input type="radio" name="discomfort" value={value} checked={score === value} onChange={(event) => setScore(event.target.value)}/><span className="score-number">{Number(value).toLocaleString("ar")}</span><span className="score-description">{label}</span></label>)}</div>
            <div className="section-line section-next"><h3>صور المشكلة</h3><span aria-live="polite">{photos.length} / 5 · من صورة إلى ٥ صور</span></div>
            <label className="upload-zone"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif" multiple onChange={async (event) => { await addFiles([...event.target.files], photos, setPhotos); event.target.value = ""; }}/><span className="upload-icon"><Icon name="upload"/></span><b>اختر صوراً واضحة للمشكلة</b><small>JPG أو PNG أو WEBP أو GIF · الحد الأقصى ٥ صور</small></label>
            {photos.length > 0 && <div className="photo-list" aria-live="polite">{photos.map((photo, index) => <div key={`${photo.name}-${index}`}><img src={photo.preview} alt={`صورة البلاغ ${index + 1}`}/><span>{photo.name}</span><button type="button" onClick={() => setPhotos(photos.filter((_, current) => current !== index))} aria-label={`حذف صورة ${index + 1}`}><Icon name="close"/></button></div>)}</div>}
            <div className="wizard-actions"><button type="button" className="button button-quiet" onClick={() => setStep(2)}><Icon name="back"/>الخطوة السابقة</button><button className="button button-primary"><Icon name="send"/>إرسال البلاغ</button></div>
          </form>
        </section>}
        {notice && <div className={`notice ${noticeType}`} role="status">{notice}</div>}
      </section>

      <section className="queue-card">
        <div className="section-line"><div><p className="eyebrow">قائمة البلدية</p><h2>الفرز المقترح</h2></div><span>{queue.length} بلاغات بانتظار مراجعة البلدية</span></div>
        {queue.length === 0 ? <div className="empty-queue"><span><Icon name="queue"/></span><b>لا توجد بلاغات في الفرز المقترح</b><small>ستظهر البلاغات الجديدة هنا بعد إرسالها.</small></div> : <div className="queue-list">{queue.map((report) => <article className="queue-row" key={report.case_id}><span className="queue-rank">{report.queue_rank}</span><div className="queue-main"><div className="report-topline"><b>{report.case_id}</b><Status status={report.status}/></div><strong>{CATEGORY_LABELS[report.category]} · {report.issue_preset}</strong><small>{report.area} · درجة الانزعاج {report.discomfort_score} · {report.confirmation_count ?? 0} تأكيدات</small></div><button className="button button-outline" onClick={() => approve(report.case_id)}><Icon name="check"/>اعتماد الإرسال</button></article>)}</div>}
      </section>
      <footer><span>بلدي <i>•</i> مساحة تجريبية محلية</span><span>لا يُغلق أي بلاغ من دون صورة بعد الإصلاح وموافقة موظف البلدية.</span></footer>
    </main>

    {myReportsOpen && <Modal title="بلاغاتي" onClose={() => setMyReportsOpen(false)}><div className="modal-intro">البلاغات المرتبطة برقم الهاتف الموثق.</div>{citizenReports.length === 0 ? <div className="modal-empty"><Icon name="case"/><b>ما أرسلت أي بلاغ بعد</b><small>ابدأ بإنشاء بلاغ جديد وسيظهر هنا.</small></div> : <div className="my-report-list">{citizenReports.map((report) => <article className="my-report-row" key={report.case_id}><div className="my-report-summary"><div className="report-topline"><b>{report.case_id}</b><Status status={report.status}/></div><strong>{report.issue_preset}</strong><small>{report.area} · {CATEGORY_LABELS[report.category]}</small></div>{report.status === "Suggested Triage" && <button className="icon-button edit-button" onClick={() => openEdit(report)} aria-label={`تعديل البلاغ ${report.case_id}`} title="تعديل البلاغ"><Icon name="edit"/></button>}</article>)}</div>}</Modal>}

    {editingId && editForm && <Modal title={`تعديل البلاغ ${editingId}`} onClose={() => { setEditingId(null); setEditForm(null); }}><form className="edit-form" onSubmit={saveEdit}><label className="field"><span>المنطقة</span><input value={editForm.area} onChange={(event) => setEditForm({ ...editForm, area: event.target.value })}/></label><label className="field"><span>تصنيف المشكلة</span><select value={editForm.category} onChange={(event) => setEditForm({ ...editForm, category: event.target.value, issuePreset: "" })}>{Object.entries(CATEGORY_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><label className="field"><span>وصف المشكلة من القائمة</span><select value={editForm.issuePreset} onChange={(event) => setEditForm({ ...editForm, issuePreset: event.target.value })}><option value="">اختر وصف المشكلة</option>{(ISSUE_PRESETS[editForm.category] ?? []).map((preset) => <option key={preset} value={preset}>{preset}</option>)}</select></label><label className="field"><span>تفاصيل إضافية <small>اختياري</small></span><textarea rows="3" value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })}/></label><label className="field"><span>درجة الانزعاج</span><select value={editForm.score} onChange={(event) => setEditForm({ ...editForm, score: event.target.value })}>{Object.entries(SCORE_LABELS).map(([value, label]) => <option value={value} key={value}>{value} — {label}</option>)}</select></label><div className="section-line"><h3>الصور</h3><span aria-live="polite">{editForm.photos.length} / 5</span></div><label className="upload-zone compact-upload"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif" multiple onChange={async (event) => { await addFiles([...event.target.files], editForm.photos, (value) => setEditForm({ ...editForm, photos: value })); event.target.value = ""; }}/><span className="upload-icon"><Icon name="upload"/></span><b>إضافة صور</b></label><div className="photo-list">{editForm.photos.map((photo, index) => <div key={`${photo.photo_id ?? photo.name}-${index}`}><img src={photo.preview} alt={`صورة ${index + 1}`}/><span>{photo.name}</span><button type="button" onClick={() => setEditForm({ ...editForm, photos: editForm.photos.filter((_, current) => current !== index) })} aria-label={`حذف صورة ${index + 1}`}><Icon name="close"/></button></div>)}</div><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => withdraw(editingId)}><Icon name="withdraw"/>سحب البلاغ</button><button className="button button-primary"><Icon name="save"/>حفظ التعديل</button></div></form></Modal>}

  </div>;
}
function logPhotoValidationFailure(validation) {
  const details = validation?.details ?? {};
  console.debug("[photo-validation]", {
    fileName: details.fileName ?? "",
    mimeType: details.mimeType ?? "",
    size: details.size ?? 0,
    first8Bytes: details.first8Bytes ?? [],
    failedCheck: details.failedCheck ?? "unknown",
    reason: validation?.reason ?? validation,
  });
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    function onKeyDown(event) { if (event.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-panel" role="dialog" aria-modal="true" aria-label={title}><header className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="إغلاق"><Icon name="close"/></button></header>{children}</section></div>;
}

function Status({ status }) {
  const labels = { "Suggested Triage": "الفرز المقترح", "Clerk Approved": "معتمد للإرسال", Closed: "مغلق", Withdrawn: "مسحوب" };
  const icon = status === "Suggested Triage" ? "clock" : status === "Clerk Approved" ? "check" : status === "Closed" ? "lock" : "withdraw";
  return <span className={`status status-${status === "Suggested Triage" ? "suggested" : status === "Clerk Approved" ? "approved" : status === "Closed" ? "closed" : "withdrawn"}`}><Icon name={icon}/>{labels[status] ?? status}</span>;
}

function Icon({ name }) {
  const paths = {
    add: <><path d="M12 5v14M5 12h14"/></>, pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    confirm: <><path d="M20 7v5h-5"/><path d="M19 12a7 7 0 1 1-2-5l3 5"/><path d="m9 12 2 2 4-4"/></>, edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
    reset: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></>, check: <path d="m5 12 4 4L19 6"/>,
    sanitation: <><path d="M5 7h14l-1 13H6L5 7Z"/><path d="M4 7h16M9 7V4h6v3M10 11v5m4-5v5"/></>, electricity: <path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"/>,
    maintenance: <><path d="M3 20h18M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/></>, send: <><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>, lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    person: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>, message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/></>,
    back: <path d="m15 18-6-6 6-6"/>, next: <path d="m9 18 6-6-6-6"/>, upload: <><path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 16v4h16v-4"/></>, close: <path d="m18 6-12 12M6 6l12 12"/>,
    case: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M8 5V3h8v2M3 11h18m-11 0v2h4v-2"/></>, save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/></>,
    withdraw: <><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></>, search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    queue: <><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></>,
  };
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default App;
