const KEY = "claife-v1";
const fresh = () => ({
  foods: [], diary: [], walks: [], weights: [], meds: [], intakes: [], recipes: [],
  shopping: [], note: "", profile: { name: "", age: 30, sex: "female", height: 165, weight: 70, target: 65, plan: "sustainable", limit: 1800 }
});
let db;
try { db = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
catch { db = fresh(); }
const dateKey = (date = new Date()) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, "0"), d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
const today = dateKey();
const $ = (selector) => document.querySelector(selector);
const persist = () => { localStorage.setItem(KEY, JSON.stringify(db)); render(); };
const safe = (value) => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toast = (message) => { const el = $("#toast"); el.textContent = message; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2300); };
const byId = (id) => document.getElementById(id);
function energy() {
  const p = db.profile;
  const adj = p.sex === "male" ? 5 : p.sex === "female" ? -161 : -78;
  const bmr = Math.round(10 * p.weight + 6.25 * p.height - 5 * p.age + adj);
  const recent = db.walks.filter(w => (new Date(today) - new Date(w.date)) / 86400000 < 7);
  const minutes = recent.reduce((sum, w) => sum + w.duration, 0) / 7;
  const activity = minutes < 10 ? "Sedentary" : minutes < 30 ? "Light" : minutes < 60 ? "Moderate" : "Active";
  const tdee = Math.round(bmr * 1.2 + recent.reduce((sum, w) => sum + w.calories, 0) / 7);
  const floor = p.sex === "male" ? 1500 : 1200;
  const goal = p.plan === "manual" ? Number(p.limit) : Math.max(floor, tdee - Math.min(500, Math.max(200, Math.round(tdee * .15))));
  return { bmr, tdee, goal, activity, minutes };
}
function walkCalories(weight, distance, duration, elevation) {
  const speed = distance * 1000 / duration;
  const grade = distance > 0 ? Math.max(0, elevation / (distance * 1000)) : 0;
  const vo2 = 3.5 + .1 * speed + 1.8 * speed * grade;
  return Math.round(vo2 / 3.5 * 3.5 * weight / 200 * duration);
}
function render() {
  const logs = db.diary.filter(x => x.date === today);
  const intake = logs.reduce((n, x) => n + x.calories, 0);
  const burned = db.walks.filter(x => x.date === today).reduce((n, x) => n + x.calories, 0);
  const { bmr, tdee, goal, activity, minutes } = energy();
  const displayName = db.profile.name?.trim() || "friend";
  $("#today-label").textContent = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  $("#home-greeting").innerHTML = `Welcome back, ${safe(displayName)}.<br><em>One day at a time.</em>`;
  $("#profile-greeting").innerHTML = `${safe(displayName)}'s health<br><em>and progress.</em>`;
  $("#goal-label").textContent = `Goal ${goal} kcal`;
  $("#remaining").textContent = Math.round(goal - intake + burned);
  $("#eaten").textContent = `${Math.round(intake)} kcal`;
  $("#burned").textContent = `${Math.round(burned)} kcal`;
  $("#goal").textContent = `${goal} kcal`;
  $("#calorie-progress").style.width = `${Math.min(100, intake / Math.max(1, goal) * 100)}%`;
  $("#diary-list").innerHTML = logs.length ? logs.map(x => `<article class="entry"><div class="entry-body"><strong>${safe(x.name)} · ${safe(x.meal)}</strong><small>${x.grams} g · ${Math.round(x.calories)} kcal</small></div><button class="remove" data-delete-log="${x.id}" aria-label="Remove">×</button></article>`).join("") : `<article class="compact muted">No food logged yet. Search your saved foods above or add a new food.</article>`;
  const todayWalks = db.walks.filter(x => x.date === today);
  $("#walk-summary").textContent = todayWalks.length ? `${todayWalks.reduce((n, x) => n + x.distance, 0).toFixed(1)} km · ${Math.round(burned)} kcal` : "No walk logged";
  $("#activity-estimate").textContent = `${activity} · average ${Math.round(minutes)} walking minutes per day over the last 7 days.`;
  $("#food-list").innerHTML = db.foods.length ? db.foods.map(f => `<article class="entry"><div class="entry-body"><strong>${safe(f.name)}</strong><small>${f.calories} kcal · P ${f.protein} g · C ${f.carbs} g · F ${f.fat} g / 100 g</small></div><button class="text-button" data-log-food="${f.id}" aria-label="Add ${safe(f.name)} to diary">＋</button></article>`).join("") : `<p class="muted">Add foods to build your diary.</p>`;
  const query = $("#home-food-search").value.trim().toLocaleLowerCase();
  const matches = db.foods.filter(food => food.name.toLocaleLowerCase().includes(query)).slice(0, 8);
  $("#home-food-results").innerHTML = matches.length
    ? matches.map(food => `<article class="entry"><div class="entry-body"><strong>${safe(food.name)}</strong><small>${food.calories} kcal / 100 g</small></div><button class="text-button" data-log-food="${food.id}" aria-label="Add ${safe(food.name)} to diary">＋</button></article>`).join("")
    : `<p class="muted">${db.foods.length ? "No matching foods." : "Create your first food in Nutrition."}</p>`;
  $("#macro-summary").innerHTML = [
    ["Protein", logs.reduce((n, x) => n + x.protein, 0), Math.round(db.profile.weight * 1.2), "macro-protein"],
    ["Carbohydrates", logs.reduce((n, x) => n + x.carbs, 0), Math.round(goal * .5 / 4), "macro-carbs"],
    ["Fat", logs.reduce((n, x) => n + x.fat, 0), Math.round(goal * .3 / 9), "macro-fat"],
    ["Fiber", logs.reduce((n, x) => n + x.fiber, 0), 25, "macro-fiber"]
  ].map(([label, amount, ref, cls]) => `<div><div class="macro-head"><b class="${cls}">${label}</b><span>${Math.round(amount)} / ${ref} g</span></div><div class="macro-track"><i class="${cls}" style="width:${Math.min(100, amount / Math.max(1, ref) * 100)}%"></i></div></div>`).join("");
  $("#profile-summary").innerHTML = `<p><b>${safe(displayName)}</b> · ${db.profile.weight} kg → ${db.profile.target} kg goal</p><p class="muted">BMR ${bmr} kcal · TDEE ${tdee} kcal<br>Activity ${activity} · daily goal ${goal} kcal</p>`;
  $("#profile-meds").innerHTML = db.meds.length ? db.meds.map(m => {
    const taken = db.intakes.some(i => i.date === today && i.id === m.id);
    return `<article class="entry"><input type="checkbox" data-med="${m.id}" ${taken ? "checked" : ""} aria-label="Mark as taken"><div class="entry-body"><strong style="color:var(--pink)">${safe(m.name)}</strong><small>${safe(m.dosage)} · ${safe(m.frequency)}</small></div></article>`;
  }).join("") : `<p class="muted">No medication reminders yet.</p>`;
  $("#medication-list").innerHTML = db.meds.length ? db.meds.map(m => {
    const taken = db.intakes.some(i => i.date === today && i.id === m.id);
    return `<article class="entry"><input type="checkbox" data-med="${m.id}" ${taken ? "checked" : ""} aria-label="Mark as taken"><div class="entry-body"><strong style="color:var(--pink)">${safe(m.name)}</strong><small>${safe(m.dosage)} · ${safe(m.frequency)}</small></div></article>`;
  }).join("") : `<article class="compact muted">Add reminders from your Profile.</article>`;
  $("#recipe-list").innerHTML = db.recipes.length ? db.recipes.map(r => `<article class="entry"><div class="entry-body"><strong>${safe(r.name)}</strong><small>${r.calories} kcal per serving</small></div><button class="text-button" data-recipe="${r.id}">Add</button></article>`).join("") : `<p class="muted">Save your most-used recipes here.</p>`;
  $("#shopping-list").innerHTML = db.shopping.map(i => `<article class="entry"><input type="checkbox" data-shopping="${i.id}" ${i.checked ? "checked" : ""}><div class="entry-body"><strong>${safe(i.name)}</strong>${i.recurring ? "<small>Recurring</small>" : ""}</div><button class="remove" data-remove-shopping="${i.id}" aria-label="Remove item">×</button></article>`).join("");
  $("#notes").value = db.note || "";
  const weights = db.weights.slice(-12);
  const min = Math.min(...weights.map(x => x.weight), db.profile.target) - 2;
  const max = Math.max(...weights.map(x => x.weight), db.profile.target) + 2;
  $("#weight-chart").innerHTML = weights.length ? weights.map(x => `<span style="height:${Math.max(8, (x.weight - min) / Math.max(1, max - min) * 100)}%" title="${x.weight} kg"><small>${safe(x.date.slice(5))}</small></span>`).join("") : `<p class="muted">Log your weight to see progress here.</p>`;
}
function openDialog(id) { byId(id).showModal(); }
document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", event => {
  event.preventDefault();
  const tab = button.dataset.tab;
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === `${tab}-view`));
  document.querySelectorAll(".nav-item").forEach(v => v.classList.toggle("selected", v.dataset.tab === tab));
}));
document.querySelectorAll("[data-open]").forEach(button => button.addEventListener("click", () => {
  if (button.dataset.open === "profile-dialog") {
    const f = $("#profile-form");
    for (const [k, v] of Object.entries({ name: db.profile.name || "", age: db.profile.age, sex: db.profile.sex, height: db.profile.height, weight: db.profile.weight, target: db.profile.target, plan: db.profile.plan, limit: db.profile.limit })) f.elements[k].value = v;
  }
  openDialog(button.dataset.open);
}));
document.querySelectorAll(".dialog-close").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));
$("#menu-button").addEventListener("click", () => { $("#drawer").classList.add("open"); $("#scrim").classList.add("open"); });
$("#close-drawer").addEventListener("click", closeDrawer);
$("#scrim").addEventListener("click", closeDrawer);
function closeDrawer() { $("#drawer").classList.remove("open"); $("#scrim").classList.remove("open"); }
$("#food-form").addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.currentTarget);
  const food = { id: crypto.randomUUID(), name: f.get("name").trim(), calories: +f.get("calories"), protein: +f.get("protein"), carbs: +f.get("carbs"), fat: +f.get("fat"), fiber: +f.get("fiber"), density: +f.get("density") };
  db.foods.push(food);
  const grams = Number(prompt("Enter the amount in grams to log now (cancel to save the food only):", "100"));
  if (grams > 0) db.diary.push({ ...food, id: crypto.randomUUID(), date: today, meal: "Spuntini", grams, calories: food.calories * grams / 100, protein: food.protein * grams / 100, carbs: food.carbs * grams / 100, fat: food.fat * grams / 100, fiber: food.fiber * grams / 100 });
  e.currentTarget.reset(); byId("food-dialog").close(); persist(); toast("Food saved on this device.");
});
$("#walk-form").addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.currentTarget);
  const distance = +f.get("distance"), duration = +f.get("duration"), elevation = +f.get("elevation");
  db.walks.push({ id: crypto.randomUUID(), date: today, distance, duration, elevation, steps: +f.get("steps"), calories: walkCalories(db.profile.weight, distance, duration, elevation) });
  e.currentTarget.reset(); byId("walk-dialog").close(); persist(); toast("Walk saved.");
});
$("#profile-form").addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.currentTarget);
  db.profile = { name: f.get("name").trim(), age: +f.get("age"), sex: f.get("sex"), height: +f.get("height"), weight: +f.get("weight"), target: +f.get("target"), plan: f.get("plan"), limit: +f.get("limit") };
  byId("profile-dialog").close(); persist(); toast("Profile updated.");
});
$("#weight-form").addEventListener("submit", e => { e.preventDefault(); const weight = +new FormData(e.currentTarget).get("weight"); db.weights.push({ date: today, weight }); db.profile.weight = weight; byId("weight-dialog").close(); persist(); });
$("#med-form").addEventListener("submit", e => { e.preventDefault(); const f = new FormData(e.currentTarget); db.meds.push({ id: crypto.randomUUID(), name: f.get("name"), dosage: f.get("dosage"), frequency: f.get("frequency") }); byId("med-dialog").close(); persist(); });
$("#recipe-form").addEventListener("submit", e => { e.preventDefault(); const f = new FormData(e.currentTarget); db.recipes.push({ id: crypto.randomUUID(), name: f.get("name"), calories: +f.get("calories"), protein: +f.get("protein"), carbs: +f.get("carbs"), fat: +f.get("fat") }); byId("recipe-dialog").close(); persist(); });
$("#shopping-form").addEventListener("submit", e => { e.preventDefault(); db.shopping.push({ id: crypto.randomUUID(), name: $("#shopping-name").value.trim(), recurring: $("#shopping-recurring").checked, checked: false }); $("#shopping-name").value = ""; persist(); });
$("#save-note").addEventListener("click", () => { db.note = $("#notes").value; persist(); toast("Note saved."); });
$("#readd-recurring").addEventListener("click", () => { db.shopping.filter(x => x.recurring).forEach(x => db.shopping.push({ ...x, id: crypto.randomUUID(), checked: false })); persist(); });
document.addEventListener("click", e => {
  const foodButton = e.target.closest("[data-log-food]");
  if (foodButton) {
    const food = db.foods.find(x => x.id === foodButton.dataset.logFood);
    if (food) {
      const quantity = Number(prompt("Enter an amount to log:", "100"));
      if (quantity > 0) {
        const unit = (prompt("Unit: g, ml, level teaspoon, heaped teaspoon, level tablespoon, heaped tablespoon, or ladle", "g") || "g").toLowerCase();
        const volume = ({ ml: 1, "level teaspoon": 5, "heaped teaspoon": 7.5, "level tablespoon": 15, "heaped tablespoon": 22.5, ladle: 100 })[unit];
        const grams = volume ? quantity * volume * (food.density || 1) : quantity;
        const ratio = grams / 100;
        db.diary.push({ ...food, id: crypto.randomUUID(), date: today, meal: "Snack", grams, calories: food.calories * ratio, protein: food.protein * ratio, carbs: food.carbs * ratio, fat: food.fat * ratio, fiber: food.fiber * ratio });
        persist();
      }
    }
  }
  const log = e.target.closest("[data-delete-log]"); if (log) { db.diary = db.diary.filter(x => x.id !== log.dataset.deleteLog); persist(); }
  const recipe = e.target.closest("[data-recipe]"); if (recipe) {
    const r = db.recipes.find(x => x.id === recipe.dataset.recipe);
    db.diary.push({ ...r, id: crypto.randomUUID(), date: today, meal: "Lunch", grams: 1 }); persist(); toast("Serving added to diary.");
  }
  const item = e.target.closest("[data-remove-shopping]"); if (item) { db.shopping = db.shopping.filter(x => x.id !== item.dataset.removeShopping); persist(); }
  if (e.target.matches("[data-med]")) {
    const id = e.target.dataset.med;
    db.intakes = db.intakes.filter(i => !(i.date === today && i.id === id));
    if (e.target.checked) db.intakes.push({ date: today, id });
    persist();
  }
  if (e.target.matches("[data-shopping]")) { const item = db.shopping.find(x => x.id === e.target.dataset.shopping); if (item) item.checked = e.target.checked; persist(); }
});
$("#export-json").addEventListener("click", () => {
  const days = +$("#export-period").value, end = new Date(), start = new Date(end.getTime() - (days - 1) * 86400000);
  const between = date => date >= dateKey(start) && date <= dateKey(end);
  const backup = { version: 1, exportedAt: new Date().toISOString(), period: { from: dateKey(start), to: dateKey(end) }, profile: db.profile, diary: db.diary.filter(x => between(x.date)), walks: db.walks.filter(x => between(x.date)), weights: db.weights.filter(x => between(x.date)), medications: db.meds, intakes: db.intakes.filter(x => between(x.date)), foods: db.foods, recipes: db.recipes };
  const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" })); link.download = `claife-${dateKey(start)}-${dateKey(end)}.json`; link.click(); URL.revokeObjectURL(link.href);
});
$("#home-food-search").addEventListener("input", render);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => toast("Offline cache is unavailable."));
window.addEventListener("online", () => $("#connection-status").textContent = "● Online · data stored locally");
window.addEventListener("offline", () => $("#connection-status").textContent = "● Offline · data stored locally");
render();
