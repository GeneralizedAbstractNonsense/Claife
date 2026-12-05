const KEY = "claife-v1";
const { dailyCalorieTarget, cycleStatistics, fullBackup, isValidDateKey, upsertWeightEntry, buildMedicalReport } = window.ClaifeDomain;
const dateKey = (date = new Date()) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, "0"), d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
const today = dateKey();
const defaultProfile = () => ({
  name: "", age: 30, sex: "female", height: 165, weight: 70, target: 65, plan: "lose", limit: 1800,
  onboardingComplete: false, biologicalSelection: "F", isTrans: false, isOnHormones: false,
  hormoneType: "", hormoneRegimen: "", hormoneDosage: "", hormoneStartDate: "", monthsAtTargetHormone: 0,
  hormoneLevelsAtTarget: false, intersexProfileType: "condition", intersexCondition: "", customIntersexCondition: "",
  chromosomes: "XX", estradiolPgMl: null, testosteroneNgDl: null, bodyFatPercent: null,
  menstrualCycleActive: false, cycleTrackingEnabled: false
});
const fresh = () => ({
  foods: [], diary: [], walks: [], weights: [], meds: [], intakes: [], recipes: [], bloodTests: [], cycleEntries: [],
  shopping: [], note: "", selectedDate: today, profile: defaultProfile()
});
let db;
let hasSavedWebData = false;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || "null");
  hasSavedWebData = Boolean(saved);
  db = { ...fresh(), ...(saved || {}), profile: { ...defaultProfile(), ...(saved?.profile || {}) } };
  if (saved?.profile && !Object.hasOwn(saved.profile, "onboardingComplete")) db.profile.onboardingComplete = true;
} catch {
  db = fresh();
}
function toLocalDateTime(epochMillis) {
  const date = new Date(epochMillis);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
const $ = (selector) => document.querySelector(selector);
const persist = () => { localStorage.setItem(KEY, JSON.stringify(db)); window.claifeHasLocalData = true; render(); };
const safe = (value) => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toast = (message) => { const el = $("#toast"); el.textContent = message; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2300); };
const byId = (id) => document.getElementById(id);
const selectedDay = () => db.selectedDate || today;
window.claifeHasLocalData = hasSavedWebData;
let pendingFood = null;
let pendingRecipe = null;
let recipeDraft = [];
let dayStart = -14;
let dayEnd = 14;
let lastCenteredDay = null;
let expandingDays = false;
let barcodeStream = null;
let onboardingStep = 0;
let onboardingDraft = { ...defaultProfile(), ...db.profile };
function energy(day = selectedDay()) {
  const p = db.profile;
  const clinical = clinicalEstimate(p);
  const bmr = clinical.bmr;
  const selectedDate = new Date(`${day}T12:00:00`).getTime();
  const recent = db.walks.filter(w => {
    const ageInDays = (selectedDate - new Date(`${w.date}T12:00:00`).getTime()) / 86400000;
    return ageInDays >= 0 && ageInDays < 7;
  });
  const minutes = recent.reduce((sum, w) => sum + w.duration, 0) / 7;
  const activity = minutes < 10 ? "Sedentary" : minutes < 30 ? "Light" : minutes < 60 ? "Moderate" : "Active";
  const tdee = Math.round(bmr * 1.2 + recent.reduce((sum, w) => sum + w.calories, 0) / 7);
  const calorieGoal = dailyCalorieTarget(p, tdee, clinical.referenceProfile);
  return { bmr, tdee, goal: calorieGoal.calories, goalMode: calorieGoal.mode, activity, minutes };
}
function monthsOnHormones(profile) {
  if (!profile.isOnHormones) return 0;
  if (+profile.monthsAtTargetHormone > 0) return +profile.monthsAtTargetHormone;
  if (!profile.hormoneStartDate) return 0;
  const start = new Date(`${profile.hormoneStartDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 0;
  return Math.max(0, (new Date().getFullYear() - start.getFullYear()) * 12 + new Date().getMonth() - start.getMonth());
}
function clinicalEstimate(profile) {
  const female = -161, male = 5, intermediate = -78, months = monthsOnHormones(profile);
  const toward = (from, to) => profile.hormoneLevelsAtTarget || months >= 6 ? to : from + (to - from) * Math.max(0, months) / 6;
  let offset;
  if (profile.biologicalSelection === "N") {
    if (profile.intersexProfileType === "condition" && ["turner", "cais", "pais"].includes(profile.intersexCondition)) offset = female;
    else if (profile.intersexProfileType === "condition" && profile.intersexCondition === "klinefelter") {
      offset = !profile.isOnHormones || profile.hormoneType !== "testosterone" ? intermediate : toward(intermediate, male);
    } else {
      const base = profile.chromosomes === "XY" ? male : female;
      const target = profile.hormoneType === "estrogen" ? female : profile.hormoneType === "testosterone" ? male : base;
      offset = profile.isOnHormones ? toward(base, target) : base;
    }
  } else if (profile.isTrans) {
    const base = profile.biologicalSelection === "F" ? male : female;
    const target = profile.biologicalSelection === "F" ? female : male;
    const affirmed = profile.hormoneType === "estrogen" ? female : profile.hormoneType === "testosterone" ? male : target;
    offset = profile.isOnHormones ? toward(base, affirmed) : base;
  } else {
    const base = profile.biologicalSelection === "M" ? male : female;
    const target = profile.hormoneType === "estrogen" ? female : profile.hormoneType === "testosterone" ? male : base;
    offset = profile.isOnHormones ? toward(base, target) : base;
  }
  const fat = Number(profile.bodyFatPercent);
  const useKatch = Number.isFinite(fat) && fat > 0 && fat < 100;
  const bmr = Math.max(0, Math.round(useKatch ? 370 + 21.6 * profile.weight * (1 - fat / 100) : 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + offset));
  return { bmr, formula: useKatch ? "Katch–McArdle" : "Mifflin–St Jeor", referenceProfile: offset <= intermediate ? "F" : "M", iron: profile.menstrualCycleActive ? 18 : 8, months };
}
function walkCalories(weight, distance, duration, elevation) {
  const speed = distance * 1000 / duration;
  const grade = distance > 0 ? Math.max(0, elevation / (distance * 1000)) : 0;
  const vo2 = 3.5 + .1 * speed + 1.8 * speed * grade;
  return Math.round(vo2 / 3.5 * 3.5 * weight / 200 * duration);
}
function dayOffset(date) {
  return Math.round((new Date(`${date}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86400000);
}
function renderDayStrip(center = false) {
  const strip = $("#day-strip");
  if (!strip) return;
  const offset = dayOffset(selectedDay());
  if (offset < dayStart) dayStart = offset - 14;
  if (offset > dayEnd) dayEnd = offset + 14;
  const oldScroll = strip.scrollLeft;
  strip.innerHTML = Array.from({ length: dayEnd - dayStart + 1 }, (_, index) => {
    const distance = dayStart + index;
    const date = dateKey(new Date(new Date(`${today}T12:00:00`).getTime() + distance * 86400000));
    const value = new Date(`${date}T12:00:00`);
    const selected = date === selectedDay();
    const label = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(value);
    return `<button class="day-chip${selected ? " selected" : ""}" data-day="${date}" aria-label="${label}" aria-pressed="${selected}" ${date === today ? 'aria-current="date"' : ""}><small>${new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(value)}</small><b>${value.getDate()}</b></button>`;
  }).join("");
  if (center || lastCenteredDay !== selectedDay()) {
    lastCenteredDay = selectedDay();
    requestAnimationFrame(() => strip.querySelector(".day-chip.selected")?.scrollIntoView({ block: "nearest", inline: "center" }));
  } else {
    strip.scrollLeft = oldScroll;
  }
}
function renderFoodPicker() {
  const query = $("#food-picker-search")?.value.trim().toLocaleLowerCase() || "";
  const matchingFoods = db.foods.filter(food => food.name.toLocaleLowerCase().includes(query));
  const matchingRecipes = db.recipes.filter(recipe => recipe.name.toLocaleLowerCase().includes(query));
  const results = [
    ...matchingFoods.map(food => `<article class="entry"><div class="entry-body"><strong>${safe(food.name)}</strong><small>${Math.round(food.calories)} kcal / 100 g · Food</small></div><button class="text-button" data-select-food="${safe(food.id)}" aria-label="Select ${safe(food.name)}">＋</button></article>`),
    ...matchingRecipes.map(recipe => `<article class="entry"><div class="entry-body"><strong>${safe(recipe.name)}</strong><small>${Math.round(recipe.calories * 100 / Math.max(1, recipe.totalWeightGrams || 100))} kcal / 100 g · Recipe</small></div><button class="text-button" data-select-recipe="${safe(recipe.id)}" aria-label="Select recipe ${safe(recipe.name)}">＋</button></article>`)
  ].slice(0, 40);
  $("#food-picker-results").innerHTML = results.length
    ? results.join("")
    : `<p class="muted">${db.foods.length || db.recipes.length ? "No matching foods or recipes." : "Create a food, build a recipe, or scan a package."}</p>`;
}
function clinicalProfileMarkup(profile, prefix = "profile") {
  const field = (label, key, type = "text", value = profile[key] ?? "", attrs = "") =>
    `<label>${label}<input data-clinical-field="${key}" type="${type}" value="${safe(value)}" ${attrs}></label>`;
  const select = (label, key, options) =>
    `<label>${label}<select data-clinical-field="${key}">${options.map(([value, name]) => `<option value="${value}" ${profile[key] === value ? "selected" : ""}>${name}</option>`).join("")}</select></label>`;
  const toggle = (label, key) =>
    `<label class="check-row"><input data-clinical-field="${key}" type="checkbox" ${profile[key] ? "checked" : ""}> ${label}</label>`;
  const biological = profile.biologicalSelection === "N"
    ? `${select("Profile type", "intersexProfileType", [["condition", "Condition / variation"], ["chromosomes", "Base chromosomes"]])}
       ${profile.intersexProfileType === "condition"
         ? `${select("Condition", "intersexCondition", [["", "Select…"], ["turner", "Turner syndrome (45,X)"], ["klinefelter", "Klinefelter syndrome (47,XXY)"], ["cais", "Complete androgen insensitivity (CAIS)"], ["pais", "Partial androgen insensitivity (PAIS)"], ["cah", "Congenital adrenal hyperplasia (CAH)"], ["other", "Other variation"]])}
            ${profile.intersexCondition === "other" ? field("Describe the variation", "customIntersexCondition") : ""}`
         : `${select("Chromosomes", "chromosomes", [["XX", "XX"], ["XY", "XY"]])}${toggle("Hormone therapy", "isOnHormones")}`}`
    : `${toggle("Trans", "isTrans")}${profile.isTrans ? toggle("Hormone therapy (GAHT / HRT)", "isOnHormones") : ""}`;
  const hormone = profile.isOnHormones
    ? `<div class="clinical-subsection"><h3>Hormone therapy</h3>${select("Dominant hormone", "hormoneType", [["estrogen", "Estrogen"], ["testosterone", "Testosterone"], ["other", "Other / mixed"]])}
       ${field("Active ingredient / regimen", "hormoneRegimen")}${field("Dosage and frequency", "hormoneDosage")}
       ${field("Therapy start date", "hormoneStartDate", "date")}${field("Months at target (0 = estimate from start date)", "monthsAtTargetHormone", "number", profile.monthsAtTargetHormone, 'min="0"')}
       ${toggle("Clinician-confirmed target levels", "hormoneLevelsAtTarget")}
       ${field("Estradiol (pg/mL)", "estradiolPgMl", "number", profile.estradiolPgMl ?? "", 'step="any"')}
       ${field("Testosterone (ng/dL)", "testosteroneNgDl", "number", profile.testosteroneNgDl ?? "", 'step="any"')}</div>`
    : "";
  const estimate = clinicalEstimate(profile);
  return `<div class="clinical-editor" data-prefix="${prefix}">
    <div class="segmented" role="group" aria-label="Biological profile">
      ${["M", "F", "N"].map(value => `<button type="button" class="${profile.biologicalSelection === value ? "selected" : ""}" data-bio="${value}" aria-pressed="${profile.biologicalSelection === value}">${value}</button>`).join("")}
    </div>
    ${biological}${hormone}
    ${field("Body fat % (optional)", "bodyFatPercent", "number", profile.bodyFatPercent ?? "", 'min="1" max="99" step="any"')}
    ${toggle("Active menstrual cycle", "menstrualCycleActive")}
    <p class="muted">Estimate: BMR ${estimate.bmr} kcal/day · ${estimate.formula} · ${estimate.referenceProfile} reference · iron ${estimate.iron} mg/day. Use laboratory intervals and clinician guidance.</p>
  </div>`;
}
function renderClinicalProfile() {
  const root = $("#clinical-profile-fields");
  if (!root) return;
  root.innerHTML = clinicalProfileMarkup(db.profile);
  const saveField = target => {
    let selector;
    if (target.matches("[data-bio]")) {
      db.profile.biologicalSelection = target.dataset.bio;
      selector = `[data-bio="${target.dataset.bio}"]`;
    }
    else if (target.matches("[data-clinical-field]")) {
      const key = target.dataset.clinicalField;
      db.profile[key] = target.type === "checkbox" ? target.checked :
        target.type === "number" ? (target.value === "" ? null : Number(target.value)) : target.value;
      selector = `[data-clinical-field="${key}"]`;
    } else return;
    localStorage.setItem(KEY, JSON.stringify(db));
    render();
    requestAnimationFrame(() => root.querySelector(selector)?.focus({ preventScroll: true }));
  };
  root.onchange = event => saveField(event.target);
  root.onclick = event => { if (event.target.matches("[data-bio]")) saveField(event.target); };
}
function renderBloodTests() {
  const tests = (db.bloodTests || []).slice().sort((a, b) => String(b.datetime || "").localeCompare(String(a.datetime || "")));
  $("#blood-test-list").innerHTML = tests.length ? tests.map(test => {
    const normal = Number(test.value) >= Number(test.min) && Number(test.value) <= Number(test.max);
    return `<article class="entry"><div class="entry-body"><strong>${safe(test.name)} · ${safe(test.value)} ${safe(test.unit)}</strong><small>${safe(test.datetime?.replace("T", " ") || "")} · Lab range ${safe(test.min)}–${safe(test.max)} ${safe(test.unit)}</small></div><b class="${normal ? "normal-value" : "abnormal-value"}">${normal ? "In range" : "Out of range"}</b></article>`;
  }).join("") : `<p class="muted">Add results with their laboratory range to see changes over time.</p>`;
}
function macroMarkup(logs, calorieGoal, divisor = 1) {
  const amounts = {
    Protein: logs.reduce((sum, item) => sum + item.protein, 0) / divisor,
    Carbohydrates: logs.reduce((sum, item) => sum + item.carbs, 0) / divisor,
    Fat: logs.reduce((sum, item) => sum + item.fat, 0) / divisor,
    Fibre: logs.reduce((sum, item) => sum + item.fiber, 0) / divisor
  };
  const references = {
    Protein: Math.round(db.profile.weight * 1.2),
    Carbohydrates: Math.round(calorieGoal * 0.5 / 4),
    Fat: Math.round(calorieGoal * 0.3 / 9),
    Fibre: 25
  };
  const classes = { Protein: "macro-protein", Carbohydrates: "macro-carbs", Fat: "macro-fat", Fibre: "macro-fiber" };
  return Object.entries(amounts).map(([name, amount]) =>
    `<div><div class="macro-head"><b class="${classes[name]}">${name}</b><span>${Math.round(amount)} / ${references[name]} g</span></div><div class="macro-track"><i class="${classes[name]}" style="width:${Math.min(100, amount / Math.max(1, references[name]) * 100)}%"></i></div></div>`
  ).join("");
}
function openPrintReport(report) {
  const printWindow = window.open("about:blank", "_blank");
  if (!printWindow) {
    toast("Allow pop-ups to open the report for printing.");
    return;
  }
  const sections = report.sections.map(section =>
    `<section><h2>${safe(section.title)}</h2><ul>${section.lines.map(line => `<li>${safe(line)}</li>`).join("")}</ul></section>`
  ).join("");
  printWindow.document.open();
  printWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe(report.title)}</title><style>
    @page{size:auto;margin:18mm}*{box-sizing:border-box}body{max-width:760px;margin:32px auto;padding:0 20px;color:#171421;font:14px/1.5 Arial,sans-serif}h1{font-size:26px;margin:0 0 8px}h2{font-size:17px;border-bottom:1px solid #bbb;padding-bottom:5px;margin:22px 0 8px}.meta{color:#555;font-size:12px}ul{padding-left:20px;margin:8px 0}li{margin:0 0 5px;overflow-wrap:anywhere}section{break-inside:avoid}footer{margin-top:24px;padding-top:8px;border-top:1px solid #bbb;color:#666;font-size:11px}@media print{body{max-width:none;margin:0;padding:0}h1,h2{break-after:avoid}}
  </style></head><body><h1>${safe(report.title)}</h1><p class="meta">Period: ${safe(report.fromDate)} – ${safe(report.toDate)}<br>Generated: ${safe(report.generatedAt)}</p>${sections}<footer>Personal health record generated by Claife. Estimates are not a diagnosis or a substitute for professional medical advice.</footer></body></html>`);
  printWindow.document.close();
  printWindow.focus();
  window.setTimeout(() => {
    if (!printWindow.closed) printWindow.print();
  }, 300);
  toast("Choose Save as PDF in the print dialog.");
}
function renderNutritionStats() {
  const period = Number(document.querySelector("[data-stats-period].selected")?.dataset.statsPeriod || 7);
  const end = new Date(`${selectedDay()}T12:00:00`);
  const start = new Date(end);
  start.setDate(start.getDate() - period + 1);
  const from = dateKey(start), to = selectedDay();
  const rows = db.diary.filter(item => item.date >= from && item.date <= to);
  const calories = rows.reduce((sum, item) => sum + item.calories, 0);
  const daysWithEntries = new Set(rows.map(item => item.date)).size;
  const average = Math.round(calories / period);
  const activeAverage = Math.round(calories / Math.max(1, daysWithEntries));
  const goal = energy().goal;
  $("#nutrition-period-caption").textContent = `${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(start)} – ${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(end)}`;
  $("#nutrition-period-summary").innerHTML = `
    <div><small>Daily average</small><strong>${average} kcal</strong></div>
    <div><small>Logged days</small><strong>${daysWithEntries} / ${period}</strong></div>
    <div><small>Average on logged days</small><strong>${activeAverage} kcal</strong></div>`;
  $("#nutrition-period-macros").innerHTML = macroMarkup(rows, goal, period);
}
function renderCycleTracker() {
  const enabled = Boolean(db.profile.cycleTrackingEnabled);
  $("#cycle-enabled").checked = enabled;
  const root = $("#cycle-tracker-fields");
  const homeCard = $("#cycle-home-card");
  homeCard.hidden = !enabled;
  if (!enabled) {
    root.innerHTML = "";
    $("#cycle-history").innerHTML = "";
    return;
  }
  const statistics = cycleStatistics(db.cycleEntries, today);
  const starts = db.cycleEntries.filter(item => item.periodStarted && item.date <= today).map(item => item.date).sort();
  const latestStart = starts.at(-1);
  const intervalSummary = statistics.medianCycleDays === null
    ? "Log at least two period start dates to see your recorded cycle interval."
    : statistics.cycleIntervalsRecorded > 1
      ? `Median interval ${statistics.medianCycleDays} days (${statistics.shortestRecentCycleDays}–${statistics.longestRecentCycleDays} days across recent records).`
      : `One recorded interval: ${statistics.medianCycleDays} days.`;
  $("#home-cycle-summary").textContent = latestStart
    ? `Last recorded start ${latestStart}. ${intervalSummary}`
    : "Log the first day of bleeding to start your personal history.";
  const entry = db.cycleEntries.find(item => item.date === selectedDay()) || {};
  const symptoms = new Set(String(entry.symptoms || "").split("|").filter(Boolean));
  const symptomOptions = ["Cramps", "Headache", "Bloating", "Fatigue", "Breast tenderness", "Mood changes", "Back pain", "Acne", "Cravings", "Sleep changes"];
  const history = db.cycleEntries.slice().sort((a, b) => b.date.localeCompare(a.date));
  const historyMarkup = history.map(item =>
    `<article class="entry"><div class="entry-body"><strong>${safe(item.date)} · ${safe(item.flowLevel === "none" ? "No bleeding" : item.flowLevel || "Not recorded")}</strong><small>${item.periodStarted ? "Period start · " : ""}${item.periodEnded ? "Period end · " : ""}${item.painLevel == null ? "Pain not recorded" : `Pain ${Number(item.painLevel)}/10`}${item.symptoms ? ` · ${safe(item.symptoms.split("|").join(", "))}` : ""}${item.mood ? ` · ${safe(item.mood)}` : ""}</small></div></article>`
  ).join("");
  root.innerHTML = `<form id="cycle-entry-form" class="cycle-entry-form">
    <p class="muted">For ${safe(selectedDay())}. Log only what you notice; skipped dates are not treated as symptom-free.</p>
    <section class="cycle-statistics" aria-label="Cycle history summary" aria-live="polite">
      <div><small>Recorded starts</small><strong>${statistics.startsRecorded}</strong></div>
      <div><small>Median cycle interval</small><strong>${statistics.medianCycleDays === null ? "—" : `${statistics.medianCycleDays} days`}</strong></div>
      <div><small>Last complete period length</small><strong>${statistics.completedBleedingDays === null ? "—" : `${statistics.completedBleedingDays} days`}</strong></div>
      <p class="muted">These are calculations from dates you recorded, not a medical assessment or a prediction.</p>
    </section>
    <div class="form-grid">
      <label>Bleeding<select name="flowLevel">
        ${[["not_recorded","Not recorded"],["none","No bleeding"],["spotting","Spotting"],["light","Light"],["medium","Medium"],["heavy","Heavy"]].map(([value,label]) => `<option value="${value}" ${(entry.flowLevel || "not_recorded") === value ? "selected" : ""}>${label}</option>`).join("")}
      </select></label>
      <label>Mood (optional)<select name="mood">
        ${["","Good","Low","Anxious","Irritable","Other"].map(value => `<option value="${safe(value)}" ${entry.mood === value ? "selected" : ""}>${value || "Not recorded"}</option>`).join("")}
      </select></label>
      <label>Discharge (optional)<select name="discharge">
        ${["","Dry","Sticky","Creamy","Egg-white","Other"].map(value => `<option value="${safe(value)}" ${entry.discharge === value ? "selected" : ""}>${value || "Not recorded"}</option>`).join("")}
      </select></label>
      <label class="check-row"><input name="painRecorded" type="checkbox" ${entry.painLevel != null ? "checked" : ""}> Record pain score</label>
      <label>Pain or cramps (0–10)<input name="painLevel" type="range" min="0" max="10" value="${Number(entry.painLevel || 0)}" ${entry.painLevel == null ? "disabled" : ""}><output id="cycle-pain-value" aria-live="polite">${entry.painLevel == null ? "—" : Number(entry.painLevel)}</output></label>
    </div>
    <div class="cycle-checks">
      <label class="check-row"><input name="periodStarted" type="checkbox" ${entry.periodStarted ? "checked" : ""}> Period started on this date</label>
      <label class="check-row"><input name="periodEnded" type="checkbox" ${entry.periodEnded ? "checked" : ""}> Period ended on this date</label>
    </div>
    <fieldset><legend>Symptoms (optional)</legend><div class="cycle-symptoms">
      ${symptomOptions.map(value => `<label class="check-row"><input type="checkbox" name="symptoms" value="${value}" ${symptoms.has(value) ? "checked" : ""}> ${value}</label>`).join("")}
    </div></fieldset>
    <label>Personal note (optional)<textarea name="note" rows="2" maxlength="500">${safe(entry.note || "")}</textarea></label>
    <div class="dialog-actions"><button class="button" type="submit">Save this day</button>${entry.id ? '<button class="text-button" type="button" id="delete-cycle-entry">Delete this day</button>' : ""}</div>
  </form>`;
  const painInput = root.querySelector('[name="painLevel"]');
  const painToggle = root.querySelector('[name="painRecorded"]');
  painToggle.addEventListener("change", () => {
    painInput.disabled = !painToggle.checked;
    $("#cycle-pain-value").textContent = painToggle.checked ? painInput.value : "—";
  });
  painInput.addEventListener("input", event => {
    $("#cycle-pain-value").value = event.target.value;
    $("#cycle-pain-value").textContent = event.target.value;
  });
  root.querySelector("#cycle-entry-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const saved = {
      id: entry.id || crypto.randomUUID(), date: selectedDay(), flowLevel: form.get("flowLevel"),
      periodStarted: form.has("periodStarted"), periodEnded: form.has("periodEnded"),
      painLevel: form.has("painRecorded") ? Number(form.get("painLevel") || 0) : null, symptoms: form.getAll("symptoms").join("|"),
      mood: form.get("mood"), discharge: form.get("discharge"), note: String(form.get("note") || "").trim()
    };
    db.cycleEntries = [...db.cycleEntries.filter(item => item.date !== saved.date), saved];
    persist();
    toast("Cycle entry saved on this device.");
  });
  root.querySelector("#delete-cycle-entry")?.addEventListener("click", () => {
    if (!window.confirm(`Delete the cycle entry for ${selectedDay()}?`)) return;
    db.cycleEntries = db.cycleEntries.filter(item => item.date !== selectedDay());
    persist();
    toast("Cycle entry deleted.");
  });
  $("#cycle-history").innerHTML = history.length
    ? `<details class="card cycle-history"><summary>View all ${history.length} logged days</summary><div class="stack">${historyMarkup}</div></details>`
    : `<p class="muted">Your saved entries will appear here.</p>`;
}
function renderRecipeBuilder() {
  const query = $("#recipe-food-search").value.trim().toLocaleLowerCase();
  const foods = db.foods.filter(food => food.name.toLocaleLowerCase().includes(query));
  $("#recipe-food-picker").innerHTML = foods.map(food => {
    const added = recipeDraft.some(item => item.foodId === food.id);
    return `<article class="entry"><div class="entry-body"><strong>${safe(food.name)}</strong><small>${food.calories} kcal / 100 g</small></div><button type="button" class="text-button" data-add-recipe-food="${safe(food.id)}" aria-label="${added ? "Already added" : `Add ${safe(food.name)} to recipe`}" ${added ? "disabled" : ""}>${added ? "Added" : "Add"}</button></article>`;
  }).join("") || `<p class="muted">Create foods first to build a recipe.</p>`;
  $("#recipe-ingredients").innerHTML = recipeDraft.map((item, index) => {
    const food = db.foods.find(entry => entry.id === item.foodId);
    return `<article class="entry"><div class="entry-body"><strong>${safe(food?.name || "Food")}</strong></div><label class="ingredient-grams">g<input type="number" min=".1" step="any" value="${safe(item.grams)}" data-recipe-grams="${index}" aria-label="Grams of ${safe(food?.name || "food")}"></label><button type="button" class="remove" data-remove-recipe-food="${index}" aria-label="Remove ${safe(food?.name || "food")} ingredient">×</button></article>`;
  }).join("");
  $("#save-recipe").disabled = !$("#recipe-form").elements.name.value.trim() || !recipeDraft.length || recipeDraft.some(item => !(Number(item.grams) > 0));
}
function render() {
  const day = selectedDay();
  const logs = db.diary.filter(x => x.date === day);
  const intake = logs.reduce((n, x) => n + x.calories, 0);
  const burned = db.walks.filter(x => x.date === day).reduce((n, x) => n + x.calories, 0);
  const { bmr, tdee, goal, goalMode, activity, minutes } = energy();
  const displayName = db.profile.name?.trim() || "friend";
  const selectedDateValue = new Date(`${day}T12:00:00`);
  $("#today-label").textContent = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long" }).format(selectedDateValue);
  $("#calendar-month-label").textContent = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(selectedDateValue);
  $("#calendar-date-picker").value = day;
  $("#home-nutrients-heading").textContent = `Nutrients for ${day === today ? "today" : selectedDateValue.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  $("#selected-date-type").textContent = day > today ? "Planning ahead" : day < today ? "Past day" : "Today";
  $("#nutrition-date-label").textContent = `NUTRITION · ${day === today ? "TODAY" : selectedDateValue.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase()}`;
  $("#go-to-today").hidden = day === today;
  renderDayStrip();
  $("#home-greeting").innerHTML = `Welcome back, ${safe(displayName)}.<br><em>One day at a time.</em>`;
  $("#profile-greeting").innerHTML = `${safe(displayName)}'s health<br><em>and progress.</em>`;
  const goalLabel = { maintain: "Maintenance", lose: "Weight loss", manual: "Manual target" }[goalMode];
  $("#goal-label").textContent = `${goalLabel} · ${goal} kcal`;
  $("#remaining").textContent = Math.round(goal - intake + burned);
  $("#eaten").textContent = `${Math.round(intake)} kcal`;
  $("#burned").textContent = `${Math.round(burned)} kcal`;
  $("#goal").textContent = `${goal} kcal`;
  const progress = Math.max(0, Math.min(100, intake / Math.max(1, goal) * 100));
  $("#calorie-progress").style.width = `${progress}%`;
  $("#calorie-progress").parentElement.setAttribute("aria-valuenow", String(Math.round(progress)));
  $("#diary-list").innerHTML = logs.length ? logs.map(x => {
    const times = x.mealStartTime || x.mealEndTime ? ` · ${x.mealStartTime || "—"}–${x.mealEndTime || "—"}` : "";
    return `<article class="entry"><div class="entry-body"><strong>${safe(x.name)} · ${safe(x.meal)}</strong><small>${x.grams} g · ${Math.round(x.calories)} kcal${times}</small></div><button class="remove" data-delete-log="${safe(x.id)}" aria-label="Remove ${safe(x.name)} from ${safe(x.meal)}">×</button></article>`;
  }).join("") : `<article class="compact muted">Nothing logged for this day yet. Use + Food to add an item.</article>`;
  const todayWalks = db.walks.filter(x => x.date === day);
  $("#activity-day-label").textContent = `Activity logged ${day === today ? "today" : day > today ? "on this future day" : "on this day"}`;
  $("#walk-summary").textContent = todayWalks.length ? `${todayWalks.reduce((n, x) => n + x.distance, 0).toFixed(1)} km · ${Math.round(burned)} kcal` : "No walk logged";
  $("#activity-estimate").textContent = `${activity} · average ${Math.round(minutes)} walking minutes per day over the last 7 days.`;
  $("#food-list").innerHTML = db.foods.length ? db.foods.map(f => `<article class="entry"><div class="entry-body"><strong>${safe(f.name)}</strong><small>${f.calories} kcal · P ${f.protein} g · C ${f.carbs} g · F ${f.fat} g / 100 g</small></div><button class="text-button" data-log-food="${safe(f.id)}" aria-label="Add ${safe(f.name)} to diary">＋</button></article>`).join("") : `<p class="muted">Add foods to build your diary.</p>`;
  renderFoodPicker();
  $("#macro-summary").innerHTML = macroMarkup(logs, goal);
  $("#home-macro-summary").innerHTML = macroMarkup(logs, goal);
  renderNutritionStats();
  renderCycleTracker();
  $("#profile-summary").innerHTML = `<p><b>${safe(displayName)}</b> · ${db.profile.weight} kg${goalMode === "lose" ? ` → ${db.profile.target} kg target` : ""}</p><p class="muted">BMR ${bmr} kcal (${clinicalEstimate(db.profile).formula}) · estimated maintenance ${tdee} kcal<br>Activity ${activity} · ${goalLabel.toLowerCase()} goal ${goal} kcal · ${clinicalEstimate(db.profile).referenceProfile} reference profile</p>`;
  $("#profile-meds").innerHTML = db.meds.length ? db.meds.map(m => {
    const taken = db.intakes.some(i => i.date === day && i.id === m.id);
    return `<article class="entry"><input type="checkbox" data-med="${safe(m.id)}" ${taken ? "checked" : ""} aria-label="Mark ${safe(m.name)} as taken"><div class="entry-body"><strong style="color:var(--pink)">${safe(m.name)}</strong><small>${safe(m.dosage)} · ${safe(m.frequency)}</small></div></article>`;
  }).join("") : `<p class="muted">No medication reminders yet.</p>`;
  $("#medication-list").innerHTML = db.meds.length ? db.meds.map(m => {
    const taken = db.intakes.some(i => i.date === day && i.id === m.id);
    return `<article class="entry"><input type="checkbox" data-med="${safe(m.id)}" ${taken ? "checked" : ""} aria-label="Mark ${safe(m.name)} as taken"><div class="entry-body"><strong style="color:var(--pink)">${safe(m.name)}</strong><small>${safe(m.dosage)} · ${safe(m.frequency)}</small></div></article>`;
  }).join("") : `<article class="compact muted">Add reminders from your Profile.</article>`;
  $("#recipe-list").innerHTML = db.recipes.length ? db.recipes.map(r => {
    const per100 = r.totalWeightGrams > 0 ? Math.round(r.calories * 100 / r.totalWeightGrams) : Math.round(r.calories);
    const ingredientText = (r.ingredients || []).map(i => `${safe(db.foods.find(f => f.id === i.foodId)?.name || i.foodName || "Food")} ${i.grams} g`).join(", ");
    return `<article class="entry"><div class="entry-body"><strong>${safe(r.name)}</strong><small>${per100} kcal / 100 g${ingredientText ? ` · ${ingredientText}` : ""}</small></div><button class="text-button" data-recipe="${safe(r.id)}" aria-label="Add ${safe(r.name)} to diary">＋</button></article>`;
  }).join("") : `<p class="muted">Save recipes from your food library.</p>`;
  $("#shopping-list").innerHTML = db.shopping.map(i => `<article class="entry"><input type="checkbox" data-shopping="${safe(i.id)}" ${i.checked ? "checked" : ""} aria-label="Mark ${safe(i.name)} as purchased"><div class="entry-body"><strong>${safe(i.name)}</strong>${i.recurring ? "<small>Recurring</small>" : ""}</div><button class="remove" data-remove-shopping="${safe(i.id)}" aria-label="Remove ${safe(i.name)} from shopping list">×</button></article>`).join("");
  $("#notes").value = db.note || "";
  const weights = db.weights.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
  const min = Math.min(...weights.map(x => x.weight), db.profile.target) - 2;
  const max = Math.max(...weights.map(x => x.weight), db.profile.target) + 2;
  $("#weight-chart").innerHTML = weights.length ? weights.map(x => `<span style="height:${Math.max(8, (x.weight - min) / Math.max(1, max - min) * 100)}%" title="${x.weight} kg"><small>${safe(x.date.slice(5))}</small></span>`).join("") : `<p class="muted">Log your weight to see progress here.</p>`;
  $("#weight-chart").setAttribute("aria-label", weights.length
    ? `Weight history: ${weights.map(item => `${item.date}, ${item.weight} kilograms`).join("; ")}`
    : "Weight history is empty. Log a weight to start.");
  renderClinicalProfile();
  renderBloodTests();
}
function renderOnboarding() {
  const fields = $("#onboarding-fields");
  $("#onboarding-step-label").textContent = `Step ${onboardingStep + 1} of 3`;
  $("#onboarding-back").hidden = onboardingStep === 0;
  $("#onboarding-next").textContent = onboardingStep === 2 ? "Finish setup" : "Continue";
  if (onboardingStep === 0) {
    fields.innerHTML = `<p class="muted">A few basics help personalise your daily estimates.</p>
      <label>Your name (optional)<input data-onboard="name" value="${safe(onboardingDraft.name)}"></label>
      <label>Age<input data-onboard="age" type="number" min="13" max="120" value="${safe(onboardingDraft.age)}" required></label>
      <label>Height (cm)<input data-onboard="height" type="number" min="100" step="any" value="${safe(onboardingDraft.height)}" required></label>
      <label>Current weight (kg)<input data-onboard="weight" type="number" min="25" step="any" value="${safe(onboardingDraft.weight)}" required></label>`;
  } else if (onboardingStep === 1) {
    fields.innerHTML = `<p class="muted">Set a goal now, or change it later in Profile.</p>
      <label data-onboard-target>Target weight (kg)<input data-onboard="target" type="number" min="25" step="any" value="${safe(onboardingDraft.target)}"></label>
      <label>Calorie goal<select data-onboard="plan"><option value="maintain">Maintain current weight</option><option value="lose">Lose weight gradually</option><option value="manual">Set calorie target manually</option></select></label>
      <label data-onboard-limit>Daily calorie target<input data-onboard="limit" type="number" min="800" value="${safe(onboardingDraft.limit)}"></label>
      <p class="muted" data-goal-help aria-live="polite"></p>`;
    const plan = fields.querySelector('[data-onboard="plan"]');
    plan.value = normalizedGoalMode(onboardingDraft);
    plan.addEventListener("change", () => syncGoalControls(fields, plan.value));
    syncGoalControls(fields, plan.value);
  } else {
    fields.innerHTML = `<p class="muted">Optional estimate settings. You can leave the defaults and update them later.</p><div id="onboarding-clinical"></div>`;
    const root = $("#onboarding-clinical");
    root.innerHTML = clinicalProfileMarkup(onboardingDraft, "onboarding");
    const saveClinical = event => {
      const target = event.target;
      let selector;
      if (target.matches("[data-bio]")) {
        onboardingDraft.biologicalSelection = target.dataset.bio;
        selector = `[data-bio="${target.dataset.bio}"]`;
      }
      else if (target.matches("[data-clinical-field]")) {
        const key = target.dataset.clinicalField;
        onboardingDraft[key] = target.type === "checkbox" ? target.checked :
          target.type === "number" ? (target.value === "" ? null : Number(target.value)) : target.value;
        selector = `[data-clinical-field="${key}"]`;
      } else return;
      renderOnboarding();
      requestAnimationFrame(() => $("#onboarding-clinical").querySelector(selector)?.focus({ preventScroll: true }));
    };
    root.onchange = saveClinical;
    root.onclick = event => { if (event.target.matches("[data-bio]")) saveClinical(event); };
  }
}
function normalizedGoalMode(profile) {
  if (["maintain", "lose", "manual"].includes(profile.plan)) return profile.plan;
  if (profile.plan === "manual" || profile.sustainablePlan === false) return "manual";
  return Number(profile.target) < Number(profile.weight) ? "lose" : "maintain";
}
function syncGoalControls(container, mode) {
  const limitLabel = container.querySelector("[data-onboard-limit]") || $("#profile-limit-field");
  const limitInput = container.querySelector('[data-onboard="limit"], [name="limit"]') ||
    (container === $("#profile-form") ? container.elements.limit : null);
  const targetLabel = container.querySelector("[data-onboard-target]") || $("#profile-target-field");
  const targetInput = container.querySelector('[data-onboard="target"], [name="target"]') ||
    (container === $("#profile-form") ? container.elements.target : null);
  const weightInput = container.querySelector('[data-onboard="weight"], [name="weight"]') ||
    (container === $("#profile-form") ? container.elements.weight : null);
  const help = container.querySelector("[data-goal-help]") || $("#profile-goal-help");
  const showManual = mode === "manual";
  if (limitLabel) limitLabel.hidden = !showManual;
  if (limitInput) {
    limitInput.disabled = !showManual;
    limitInput.required = showManual;
  }
  if (targetLabel) targetLabel.hidden = mode === "maintain";
  if (targetInput) {
    targetInput.required = mode === "lose";
    if (mode === "maintain" && weightInput) targetInput.value = weightInput.value || String(onboardingDraft.weight);
  }
  if (help) {
    help.textContent = mode === "maintain"
      ? "Your daily calorie goal will match your estimated maintenance needs (TDEE)."
      : mode === "lose"
        ? "Your daily calorie goal will use a gradual deficit from your estimated maintenance needs."
        : "Your daily calorie goal will use the value you enter.";
  }
}
function normalizeImportedBackup(backup) {
  const sourceProfile = backup.profile || {};
  const clinical = backup.clinicalProfile || {};
  db.profile = {
    ...db.profile,
    ...sourceProfile,
    name: sourceProfile.name ?? sourceProfile.displayName ?? db.profile.name,
    age: sourceProfile.age ?? db.profile.age,
    height: sourceProfile.height ?? sourceProfile.heightCm ?? db.profile.height,
    weight: sourceProfile.weight ?? sourceProfile.weightKg ?? db.profile.weight,
    target: sourceProfile.target ?? sourceProfile.targetWeightKg ?? db.profile.target,
    limit: sourceProfile.limit ?? sourceProfile.calorieLimit ?? db.profile.limit,
    plan: normalizedGoalMode({
      ...db.profile,
      ...sourceProfile,
      weight: sourceProfile.weight ?? sourceProfile.weightKg ?? db.profile.weight,
      target: sourceProfile.target ?? sourceProfile.targetWeightKg ?? db.profile.target,
      plan: sourceProfile.plan ?? (sourceProfile.sustainablePlan === false ? "manual" : db.profile.plan)
    }),
    biologicalSelection: clinical.biologicalSelection ?? sourceProfile.biologicalSelection ?? db.profile.biologicalSelection,
    isTrans: clinical.isTrans ?? sourceProfile.isTrans ?? db.profile.isTrans,
    isOnHormones: clinical.isOnHormones ?? sourceProfile.isOnHormones ?? db.profile.isOnHormones,
    hormoneType: clinical.hormoneType ?? db.profile.hormoneType,
    hormoneRegimen: clinical.hormoneRegimen ?? clinical.hormoneRegimenList ?? db.profile.hormoneRegimen,
    hormoneDosage: clinical.hormoneDosage ?? db.profile.hormoneDosage,
    hormoneStartDate: clinical.hormoneStartDate ?? db.profile.hormoneStartDate,
    monthsAtTargetHormone: clinical.monthsOnHormones ?? clinical.monthsAtTargetHormone ?? db.profile.monthsAtTargetHormone,
    hormoneLevelsAtTarget: clinical.hormoneLevelsAtTarget ?? db.profile.hormoneLevelsAtTarget,
    intersexProfileType: clinical.intersexProfileType ?? db.profile.intersexProfileType,
    intersexCondition: clinical.intersexCondition ?? db.profile.intersexCondition,
    customIntersexCondition: clinical.customIntersexCondition ?? db.profile.customIntersexCondition,
    chromosomes: clinical.chromosomes ?? db.profile.chromosomes,
    estradiolPgMl: clinical.estradiolPgMl ?? db.profile.estradiolPgMl,
    testosteroneNgDl: clinical.testosteroneNgDl ?? db.profile.testosteroneNgDl,
    bodyFatPercent: clinical.bodyFatPercent ?? db.profile.bodyFatPercent,
    menstrualCycleActive: clinical.menstrualCycleActive ?? db.profile.menstrualCycleActive,
    cycleTrackingEnabled: clinical.cycleTrackingEnabled ?? sourceProfile.cycleTrackingEnabled ?? db.profile.cycleTrackingEnabled,
    onboardingComplete: true
  };
  const foods = backup.foods || [];
  const foodIdMap = new Map();
  db.foods = [...db.foods];
  for (const raw of foods) {
    const food = {
      id: String(raw.id || crypto.randomUUID()), name: raw.name || "Imported food",
      barcode: raw.barcode || "", calories: Number(raw.calories ?? raw.caloriesPer100g ?? 0),
      protein: Number(raw.protein ?? raw.proteinPer100g ?? 0), carbs: Number(raw.carbs ?? raw.carbsPer100g ?? 0),
      fat: Number(raw.fat ?? raw.fatPer100g ?? 0), fiber: Number(raw.fiber ?? raw.fiberPer100g ?? 0),
      density: Number(raw.density ?? raw.densityGramsPerMl ?? 1)
    };
    const existing = food.barcode && db.foods.find(item => item.barcode === food.barcode);
    const savedFood = existing || food;
    if (!existing) db.foods.push(savedFood);
    foodIdMap.set(String(raw.id), savedFood.id);
    foodIdMap.set(savedFood.name.toLowerCase(), savedFood.id);
  }
  const sourceDiary = backup.diary || backup.foodDiary || [];
  db.diary.push(...sourceDiary.map(item => ({
    id: crypto.randomUUID(), date: item.date || today, meal: item.meal || "Snack",
    name: item.name || item.food || item.foodName || "Food",
    foodId: foodIdMap.get(String(item.foodId)) || foodIdMap.get(String(item.name || item.food || item.foodName || "").toLowerCase()) || null,
    grams: Number(item.grams ?? item.quantityGrams ?? 0), calories: Number(item.calories || 0),
    protein: Number(item.protein ?? item.proteinGrams ?? 0), carbs: Number(item.carbs ?? item.carbsGrams ?? 0),
    fat: Number(item.fat ?? item.fatGrams ?? 0), fiber: Number(item.fiber ?? item.fiberGrams ?? 0),
    mealStartTime: item.mealStartTime || "", mealEndTime: item.mealEndTime || ""
  })));
  db.walks.push(...(backup.walks || backup.walking || []).map(item => ({
    id: crypto.randomUUID(), date: item.date || today, distance: Number(item.distance ?? item.distanceKm ?? 0),
    duration: Number(item.duration ?? item.durationMinutes ?? 0), elevation: Number(item.elevation ?? item.elevationGainMeters ?? 0),
    steps: Number(item.steps || 0), calories: Number(item.calories ?? item.caloriesBurned ?? 0)
  })));
  db.weights.push(...(backup.weights || backup.weight || []).map(item => ({
    id: crypto.randomUUID(), date: item.date || today, weight: Number(item.weight ?? item.weightKg ?? 0), note: item.note || ""
  })));
  db.meds.push(...(backup.medications || backup.medicationPlans || []).map(item => ({
    id: String(item.id || crypto.randomUUID()), name: item.name || "Medication",
    dosage: item.dosage || "", frequency: item.frequency || "Daily", scheduledTimes: item.scheduledTimes || ""
  })));
  db.intakes.push(...(backup.intakes || backup.medicationIntakes || []).map(item => ({
    id: String(item.id || db.meds.find(med => med.name === item.medication || med.name === item.medicationName)?.id || ""),
    date: item.date || today, taken: item.taken !== false
  })));
  db.bloodTests.push(...(backup.bloodTests || []).map(item => ({
    id: crypto.randomUUID(), name: item.name || item.test || item.testName || "Blood test",
    value: Number(item.value), unit: item.unit || "", min: Number(item.min ?? item.referenceMin ?? 0),
    max: Number(item.max ?? item.referenceMax ?? 0),
    datetime: item.datetime || (item.timeEpochMillis ? toLocalDateTime(Number(item.timeEpochMillis)) :
      item.date ? `${item.date}T${String(item.time || "00:00").slice(0, 5)}` : today + "T00:00")
  })));
  db.cycleEntries.push(...(backup.cycleEntries || []).map(item => ({
    id: String(item.id || crypto.randomUUID()), date: item.date || today,
    flowLevel: item.flowLevel || "none", periodStarted: Boolean(item.periodStarted),
    periodEnded: Boolean(item.periodEnded), painLevel: item.painLevel == null ? null : Number(item.painLevel),
    symptoms: Array.isArray(item.symptoms) ? item.symptoms.join("|") : String(item.symptoms || ""),
    mood: item.mood || "", discharge: item.discharge || "", note: item.note || ""
  })));
  db.recipes.push(...(backup.recipes || []).map(item => ({
    id: String(item.id || crypto.randomUUID()), name: item.name || "Imported recipe",
    calories: Number(item.calories ?? item.caloriesPerServing ?? 0),
    protein: Number(item.protein ?? item.proteinPerServing ?? 0),
    carbs: Number(item.carbs ?? item.carbsPerServing ?? 0), fat: Number(item.fat ?? item.fatPerServing ?? 0),
    totalWeightGrams: Number(item.totalWeightGrams || 0),
    ingredients: (item.ingredients || []).map(ingredient => ({
      foodId: foodIdMap.get(String(ingredient.foodId)) || foodIdMap.get(String(ingredient.foodName || "").toLowerCase()),
      grams: Number(ingredient.grams ?? ingredient.quantityGrams ?? 0)
    })).filter(ingredient => ingredient.foodId && ingredient.grams > 0)
  })));
  db.shopping.push(...(backup.shopping || []).map(item => ({
    id: crypto.randomUUID(), name: item.name, recurring: Boolean(item.recurring ?? item.isRecurring),
    checked: Boolean(item.checked ?? item.isChecked)
  })).filter(item => item.name));
  if (backup.note) db.note = backup.note;
  db.selectedDate = [backup.selectedDate, backup.period?.to].find(isValidDateKey) || today;
  localStorage.setItem(KEY, JSON.stringify(db));
  render();
}
window.claifeImportLegacyBackup = raw => {
  if (window.claifeHasLocalData) return true;
  try {
    normalizeImportedBackup(JSON.parse(raw));
    window.claifeHasLocalData = true;
    byId("onboarding-dialog").close();
    toast("Your existing Claife data has been moved to this app.");
    return true;
  } catch {
    toast("Could not migrate the existing Claife data.");
    return false;
  }
};
function openDialog(id) {
  if (id === "food-picker-dialog") renderFoodPicker();
  if (id === "recipe-dialog") {
    recipeDraft = [];
    $("#recipe-form").reset();
    renderRecipeBuilder();
  }
  byId(id).showModal();
}
document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", event => {
  event.preventDefault();
  activateTab(button.dataset.tab);
}));
function activateTab(tab) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === `${tab}-view`));
  document.querySelectorAll(".nav-item").forEach(v => {
    const selected = v.dataset.tab === tab;
    v.classList.toggle("selected", selected);
    if (selected) v.setAttribute("aria-current", "page");
    else v.removeAttribute("aria-current");
  });
}
$("#open-cycle-tracker").addEventListener("click", () => {
  activateTab("profile");
  $("#cycle-card").scrollIntoView({ behavior: "smooth", block: "start" });
  $("#cycle-enabled").focus({ preventScroll: true });
});
document.querySelectorAll("[data-open]").forEach(button => button.addEventListener("click", () => {
  if (button.dataset.open === "profile-dialog") {
    const f = $("#profile-form");
    for (const [k, v] of Object.entries({ name: db.profile.name || "", age: db.profile.age, sex: db.profile.sex, height: db.profile.height, weight: db.profile.weight, target: db.profile.target, plan: normalizedGoalMode(db.profile), limit: db.profile.limit })) f.elements[k].value = v;
    syncGoalControls(f, f.elements.plan.value);
  }
  if (button.dataset.open === "blood-test-dialog") {
    const now = new Date();
    const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    $("#blood-test-form").elements.datetime.value = localNow;
  }
  openDialog(button.dataset.open);
}));
$("#profile-form").elements.plan.addEventListener("change", event => syncGoalControls($("#profile-form"), event.target.value));
document.querySelectorAll(".dialog-close").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));
$("#menu-button").addEventListener("click", () => { $("#drawer").classList.add("open"); $("#scrim").classList.add("open"); });
$("#close-drawer").addEventListener("click", closeDrawer);
$("#scrim").addEventListener("click", closeDrawer);
function closeDrawer() { $("#drawer").classList.remove("open"); $("#scrim").classList.remove("open"); }
$("#go-to-today").addEventListener("click", () => { db.selectedDate = today; persist(); });
const shiftSelectedDay = amount => {
  const date = new Date(`${selectedDay()}T12:00:00`);
  date.setDate(date.getDate() + amount);
  db.selectedDate = dateKey(date);
  persist();
};
$("#previous-day").addEventListener("click", () => shiftSelectedDay(-1));
$("#next-day").addEventListener("click", () => shiftSelectedDay(1));
$("#calendar-date-picker").addEventListener("change", event => {
  if (event.target.value) { db.selectedDate = event.target.value; persist(); }
});
$("#cycle-enabled").addEventListener("change", event => {
  db.profile.cycleTrackingEnabled = event.target.checked;
  persist();
});
$("#day-strip").addEventListener("click", event => {
  const day = event.target.closest("[data-day]")?.dataset.day;
  if (day && day !== selectedDay()) { db.selectedDate = day; persist(); }
});
document.querySelectorAll("[data-stats-period]").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll("[data-stats-period]").forEach(item => {
    const selected = item === button;
    item.classList.toggle("selected", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  renderNutritionStats();
}));
$("#day-strip").addEventListener("scroll", event => {
  if (expandingDays) return;
  const strip = event.currentTarget;
  const itemWidth = strip.querySelector(".day-chip")?.getBoundingClientRect().width + 8 || 70;
  if (strip.scrollLeft < 2) {
    expandingDays = true;
    dayStart -= 21;
    renderDayStrip();
    strip.scrollLeft += itemWidth * 21;
    requestAnimationFrame(() => { expandingDays = false; });
  } else if (strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 2) {
    expandingDays = true;
    dayEnd += 21;
    renderDayStrip();
    requestAnimationFrame(() => { expandingDays = false; });
  }
});
$("#food-picker-search").addEventListener("input", renderFoodPicker);
$("#create-food").addEventListener("click", () => {
  byId("food-picker-dialog").close();
  openDialog("food-dialog");
});
$("#scan-barcode").addEventListener("click", async () => {
  if (window.AndroidBridge?.scanBarcode) {
    window.AndroidBridge.scanBarcode();
    return;
  }
  byId("barcode-dialog").showModal();
  const message = $("#barcode-message");
  if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) {
    message.textContent = "Barcode scanning is not supported in this browser. Search saved foods or create a food instead.";
    return;
  }
  try {
    const supported = await BarcodeDetector.getSupportedFormats();
    const formats = ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code"].filter(format => supported.includes(format));
    const detector = new BarcodeDetector({ formats });
    barcodeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
    const video = $("#barcode-video");
    video.srcObject = barcodeStream;
    await video.play();
    message.textContent = "Point the camera at the barcode.";
    const scan = async () => {
      if (!byId("barcode-dialog").open) return;
      try {
        const codes = await detector.detect(video);
        const code = codes.find(item => item.rawValue)?.rawValue;
        if (code) {
          stopBarcodeScanner();
          byId("barcode-dialog").close();
          await importBarcodeFood(code);
          return;
        }
      } catch {
        message.textContent = "Could not read that code. Try moving closer or improve the lighting.";
      }
      requestAnimationFrame(scan);
    };
    requestAnimationFrame(scan);
  } catch (error) {
    message.textContent = error.name === "NotAllowedError" ? "Camera permission is needed to scan a barcode." : "Camera is unavailable. You can search or create the food instead.";
  }
});
window.claifeReceiveBarcode = barcode => importBarcodeFood(barcode);
window.claifeScannerUnavailable = () => toast("Camera permission is needed to scan a package barcode.");
function stopBarcodeScanner() {
  if (barcodeStream) barcodeStream.getTracks().forEach(track => track.stop());
  barcodeStream = null;
  $("#barcode-video").srcObject = null;
}
byId("barcode-dialog").addEventListener("close", stopBarcodeScanner);
async function importBarcodeFood(barcode) {
  const productCode = String(barcode).match(/(?<!\d)\d{8,14}(?!\d)/)?.[0];
  if (!productCode) { toast("No supported product barcode was found in that QR code."); return; }
  const existing = db.foods.find(food => food.barcode === productCode);
  if (existing) { openFoodAmount(existing); return; }
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${productCode}.json?fields=product_name,nutriments`);
    if (!response.ok) throw new Error("Food lookup failed.");
    const payload = await response.json();
    const product = payload.product;
    if (payload.status !== 1 || !product?.product_name || !product.nutriments) {
      toast("Product not found. You can create it manually.");
      return;
    }
    const nutrition = product.nutriments;
    const food = {
      id: crypto.randomUUID(), name: product.product_name, barcode: productCode,
      calories: Number(nutrition["energy-kcal_100g"] ?? Number(nutrition.energy_100g || 0) / 4.184),
      protein: Number(nutrition.proteins_100g || 0), carbs: Number(nutrition.carbohydrates_100g || 0),
      fat: Number(nutrition.fat_100g || 0), fiber: Number(nutrition.fiber_100g || 0), density: 1
    };
    db.foods.push(food);
    persist();
    openFoodAmount(food);
  } catch {
    toast("Food lookup needs an internet connection. You can create it manually.");
  }
}
function openFoodAmount(food) {
  pendingFood = food;
  $("#food-amount-title").textContent = `Add ${food.name}`;
  byId("food-amount-dialog").showModal();
}
$("#food-form").addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.currentTarget);
  const food = { id: crypto.randomUUID(), name: f.get("name").trim(), calories: +f.get("calories"), protein: +f.get("protein"), carbs: +f.get("carbs"), fat: +f.get("fat"), fiber: +f.get("fiber"), density: +f.get("density") };
  db.foods.push(food);
  e.currentTarget.reset(); byId("food-dialog").close(); persist(); toast("Food saved.");
  renderFoodPicker(); byId("food-picker-dialog").showModal();
});
$("#food-amount-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!pendingFood) return;
  const form = new FormData(e.currentTarget), grams = Number(form.get("grams"));
  if (!(grams > 0)) return;
  const factor = grams / 100;
  db.diary.push({
    ...pendingFood, id: crypto.randomUUID(), date: selectedDay(), meal: form.get("meal"), grams,
    calories: pendingFood.calories * factor, protein: pendingFood.protein * factor, carbs: pendingFood.carbs * factor,
    fat: pendingFood.fat * factor, fiber: pendingFood.fiber * factor,
    mealStartTime: form.get("mealStartTime") || "", mealEndTime: form.get("mealEndTime") || ""
  });
  e.currentTarget.reset(); byId("food-amount-dialog").close(); pendingFood = null; persist();
});
$("#walk-form").addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.currentTarget);
  const distance = +f.get("distance"), duration = +f.get("duration"), elevation = +f.get("elevation");
  db.walks.push({ id: crypto.randomUUID(), date: selectedDay(), distance, duration, elevation, steps: +f.get("steps"), calories: walkCalories(db.profile.weight, distance, duration, elevation) });
  e.currentTarget.reset(); byId("walk-dialog").close(); persist(); toast("Walk saved.");
});
$("#profile-form").addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.currentTarget);
  const weight = +f.get("weight");
  db.profile = { ...db.profile, name: f.get("name").trim(), age: +f.get("age"), sex: f.get("sex"), height: +f.get("height"), weight, target: f.get("plan") === "maintain" ? weight : Number(f.get("target") || db.profile.target), plan: f.get("plan"), limit: f.has("limit") ? +f.get("limit") : db.profile.limit };
  byId("profile-dialog").close(); persist(); toast("Profile updated.");
});
$("#weight-form").addEventListener("submit", event => {
  event.preventDefault();
  const weight = Number(new FormData(event.currentTarget).get("weight"));
  const date = selectedDay();
  db.weights = upsertWeightEntry(db.weights, date, weight);
  if (date === today) db.profile.weight = weight;
  event.currentTarget.reset();
  byId("weight-dialog").close();
  persist();
});
$("#med-form").addEventListener("submit", e => { e.preventDefault(); const f = new FormData(e.currentTarget); db.meds.push({ id: crypto.randomUUID(), name: f.get("name"), dosage: f.get("dosage"), frequency: f.get("frequency") }); byId("med-dialog").close(); persist(); });
$("#recipe-food-search").addEventListener("input", renderRecipeBuilder);
$("#recipe-form").addEventListener("input", event => {
  if (event.target.matches("[data-recipe-grams]")) recipeDraft[Number(event.target.dataset.recipeGrams)].grams = event.target.value;
  $("#save-recipe").disabled = !$("#recipe-form").elements.name.value.trim() || !recipeDraft.length || recipeDraft.some(item => !(Number(item.grams) > 0));
});
$("#recipe-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = new FormData(e.currentTarget).get("name").trim();
  const ingredients = recipeDraft.map(item => ({ foodId: item.foodId, grams: Number(item.grams) })).filter(item => item.grams > 0);
  const totalWeightGrams = ingredients.reduce((sum, item) => sum + item.grams, 0);
  const totals = ingredients.reduce((result, item) => {
    const food = db.foods.find(entry => entry.id === item.foodId);
    if (!food) return result;
    for (const key of ["calories", "protein", "carbs", "fat", "fiber"]) result[key] += Number(food[key] || 0) * item.grams / 100;
    return result;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  if (!name || !ingredients.length || !(totalWeightGrams > 0)) return;
  db.recipes.push({ id: crypto.randomUUID(), name, ...totals, totalWeightGrams, ingredients });
  byId("recipe-dialog").close(); persist(); toast("Recipe saved.");
});
$("#recipe-amount-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!pendingRecipe) return;
  const form = new FormData(e.currentTarget), grams = Number(form.get("grams"));
  if (!(grams > 0)) return;
  const portion = grams / (pendingRecipe.totalWeightGrams || 100);
  db.diary.push({
    id: crypto.randomUUID(), name: pendingRecipe.name, meal: form.get("meal"), date: selectedDay(), grams,
    calories: pendingRecipe.calories * portion, protein: pendingRecipe.protein * portion,
    carbs: pendingRecipe.carbs * portion, fat: pendingRecipe.fat * portion, fiber: pendingRecipe.fiber * portion,
    mealStartTime: form.get("mealStartTime") || "", mealEndTime: form.get("mealEndTime") || ""
  });
  byId("recipe-amount-dialog").close(); e.currentTarget.reset(); pendingRecipe = null; persist();
});
$("#blood-test-form").addEventListener("submit", e => {
  e.preventDefault();
  const form = new FormData(e.currentTarget), min = Number(form.get("min")), max = Number(form.get("max"));
  if (min > max) { toast("The lab minimum must not exceed its maximum."); return; }
  db.bloodTests.push({
    id: crypto.randomUUID(), name: form.get("name").trim(), value: Number(form.get("value")),
    unit: form.get("unit").trim(), min, max, datetime: form.get("datetime")
  });
  e.currentTarget.reset(); byId("blood-test-dialog").close(); persist(); toast("Blood test saved.");
});
$("#shopping-form").addEventListener("submit", e => { e.preventDefault(); db.shopping.push({ id: crypto.randomUUID(), name: $("#shopping-name").value.trim(), recurring: $("#shopping-recurring").checked, checked: false }); $("#shopping-name").value = ""; persist(); });
$("#save-note").addEventListener("click", () => { db.note = $("#notes").value; persist(); toast("Note saved."); });
$("#readd-recurring").addEventListener("click", () => { db.shopping.filter(x => x.recurring).forEach(x => db.shopping.push({ ...x, id: crypto.randomUUID(), checked: false })); persist(); });
document.addEventListener("click", e => {
  const selectedFood = e.target.closest("[data-select-food], [data-log-food]");
  if (selectedFood) {
    const food = db.foods.find(item => String(item.id) === String(selectedFood.dataset.selectFood || selectedFood.dataset.logFood));
    if (food) { byId("food-picker-dialog").close(); openFoodAmount(food); }
  }
  const selectedRecipe = e.target.closest("[data-select-recipe]");
  if (selectedRecipe) {
    pendingRecipe = db.recipes.find(item => String(item.id) === String(selectedRecipe.dataset.selectRecipe));
    if (pendingRecipe) {
      $("#food-picker-dialog").close();
      $("#recipe-amount-title").textContent = `Add ${pendingRecipe.name}`;
      $("#recipe-amount-form").elements.grams.value = "100";
      byId("recipe-amount-dialog").showModal();
    }
  }
  const addIngredient = e.target.closest("[data-add-recipe-food]");
  if (addIngredient) {
    const food = db.foods.find(item => String(item.id) === String(addIngredient.dataset.addRecipeFood));
    if (food && !recipeDraft.some(item => item.foodId === food.id)) recipeDraft.push({ foodId: food.id, grams: "100" });
    renderRecipeBuilder();
  }
  const removeIngredient = e.target.closest("[data-remove-recipe-food]");
  if (removeIngredient) { recipeDraft.splice(Number(removeIngredient.dataset.removeRecipeFood), 1); renderRecipeBuilder(); }
  const log = e.target.closest("[data-delete-log]"); if (log) { db.diary = db.diary.filter(x => x.id !== log.dataset.deleteLog); persist(); }
  const recipe = e.target.closest("[data-recipe]"); if (recipe) {
    pendingRecipe = db.recipes.find(x => String(x.id) === String(recipe.dataset.recipe));
    if (pendingRecipe) {
      $("#recipe-amount-title").textContent = `Add ${pendingRecipe.name}`;
      $("#recipe-amount-form").elements.grams.value = "100";
      byId("recipe-amount-dialog").showModal();
    }
  }
  const item = e.target.closest("[data-remove-shopping]"); if (item) { db.shopping = db.shopping.filter(x => x.id !== item.dataset.removeShopping); persist(); }
  if (e.target.matches("[data-med]")) {
    const id = e.target.dataset.med;
    db.intakes = db.intakes.filter(i => !(i.date === selectedDay() && i.id === id));
    if (e.target.checked) db.intakes.push({ date: selectedDay(), id, taken: true });
    persist();
  }
  if (e.target.matches("[data-shopping]")) { const item = db.shopping.find(x => x.id === e.target.dataset.shopping); if (item) item.checked = e.target.checked; persist(); }
});
$("#import-backup-button").addEventListener("click", () => $("#backup-file").click());
$("#backup-file").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    normalizeImportedBackup(JSON.parse(await file.text()));
    byId("onboarding-dialog").close();
    toast("Backup imported.");
  } catch {
    toast("Could not import that JSON backup.");
  } finally {
    event.target.value = "";
  }
});
function captureOnboardingFields() {
  for (const field of $("#onboarding-fields").querySelectorAll("[data-onboard]")) {
    const key = field.dataset.onboard;
    onboardingDraft[key] = field.type === "number" ? Number(field.value) : field.value;
  }
}
$("#onboarding-back").addEventListener("click", () => {
  captureOnboardingFields();
  onboardingStep = Math.max(0, onboardingStep - 1);
  renderOnboarding();
});
$("#onboarding-next").addEventListener("click", () => {
  captureOnboardingFields();
  if (onboardingStep === 0 && (!(onboardingDraft.age >= 13 && onboardingDraft.age <= 120) || !(onboardingDraft.height > 0) || !(onboardingDraft.weight > 0))) {
    toast("Check age, height and weight.");
    return;
  }
  if (onboardingStep === 1 && onboardingDraft.plan === "lose" && !(onboardingDraft.target > 0)) { toast("Enter a valid target weight."); return; }
  if (onboardingStep === 1 && onboardingDraft.plan === "manual" &&
      !$("#onboarding-fields").querySelector('[data-onboard="limit"]').checkValidity()) {
    toast("Enter a valid daily calorie target.");
    return;
  }
  if (onboardingStep < 2) {
    onboardingStep++;
    renderOnboarding();
    return;
  }
  db.profile = { ...onboardingDraft, onboardingComplete: true };
  byId("onboarding-dialog").close();
  persist();
});
$("#export-pdf").addEventListener("click", () => {
  const days = Number($("#report-period").value);
  const toDate = today;
  const from = new Date(`${toDate}T12:00:00`);
  from.setDate(from.getDate() - days + 1);
  const clinical = clinicalEstimate(db.profile);
  const estimates = { ...energy(toDate), formula: clinical.formula, referenceProfile: clinical.referenceProfile, iron: clinical.iron, monthsOnHormones: clinical.months };
  const report = buildMedicalReport(db, dateKey(from), toDate, estimates);
  const fileName = `claife-report-${report.fromDate}-${report.toDate}.pdf`;
  if (window.AndroidBridge?.savePdf) {
    window.AndroidBridge.savePdf(JSON.stringify(report), fileName);
  } else {
    openPrintReport(report);
  }
});
$("#export-json").addEventListener("click", async () => {
  const backup = fullBackup(db);
  const contents = JSON.stringify(backup, null, 2), fileName = `claife-full-backup-${today}.json`;
  if (window.AndroidBridge?.saveJson) {
    window.AndroidBridge.saveJson(contents, fileName);
  } else {
    const blob = new Blob([contents], { type: "application/json" });
    const file = typeof File === "function" ? new File([blob], fileName, { type: "application/json" }) : null;
    let shareFailed = false;
    if (file && navigator.canShare?.({ files: [file] }) && navigator.share) {
      try {
        await navigator.share({ files: [file], title: "Claife full backup" });
        toast("Full backup ready to save or share.");
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
        console.error("Could not share the Claife backup; falling back to download.", error);
        shareFailed = true;
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    toast(shareFailed ? "Share failed; the full backup was downloaded instead." : "Full backup downloaded. All saved dates are included.");
  }
});
window.claifeHandleBack = () => {
  const openDialog = [...document.querySelectorAll("dialog[open]")].at(-1);
  if (openDialog) { openDialog.close(); return true; }
  if ($("#drawer").classList.contains("open")) { closeDrawer(); return true; }
  return false;
};
document.querySelectorAll("dialog").forEach(dialog => {
  let start = null;
  dialog.addEventListener("touchstart", event => {
    if (event.target.closest("input,textarea,select,button")) { start = null; return; }
    const touch = event.changedTouches[0];
    start = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  dialog.addEventListener("touchend", event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
    if (Math.abs(dx) > 110 && Math.abs(dx) > Math.abs(dy) * 1.3) dialog.close();
    start = null;
  }, { passive: true });
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
render();
if (!db.profile.onboardingComplete) {
  onboardingDraft = { ...defaultProfile(), ...db.profile };
  renderOnboarding();
  byId("onboarding-dialog").showModal();
}
