const KEY = "claife-v1";
const {
  NUTRIENTS, MICRONUTRIENTS, analyzeNutrients, openFoodFactsNutrients, openFoodFactsEnergy, openFoodFactsServingGrams,
  ageFromDateOfBirth, bodyMassIndex, extractProductGtin, clinicalBmrEstimate, walkingCalories, walkingSessionEstimate, walkingActivitySummary,
  projectWeightGoal,
  labRangeStatus, nutritionLabReview, dailyCalorieTarget, cycleStatistics, menstruationPrediction, fullBackup, isValidDateKey, upsertWeightEntry, buildMedicalReport,
  explicitChromosomes
} = window.ClaifeDomain;
const dateKey = (date = new Date()) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, "0"), d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
const isAndroidWebView = Boolean(window.AndroidBridge) ||
  (/Android/i.test(navigator.userAgent) && /;\s*wv\)/i.test(navigator.userAgent));
if (isAndroidWebView) {
  document.documentElement.classList.add("android-webview");
}
const today = dateKey();
const COMMON_ALLERGENS = [
  "Gluten-containing cereals", "Crustaceans", "Eggs", "Fish", "Peanuts", "Soybeans", "Milk",
  "Tree nuts", "Celery", "Mustard", "Sesame", "Sulphites", "Lupin", "Molluscs"
];
const APP_ICON_SHAPES = Object.freeze({
  home: { color: "#c6a9ec", path: "m3 11 9-7 9 7v9h-6v-6H9v6H3v-9Z", detail: "M2 11 12 3l10 8" },
  leaf: { color: "#67c98a", path: "M20 4C12 4 5 6.8 4 12.2c-.7 3.7 2.2 6.5 5.7 5.7C15.2 17 18 10 20 4Z", detail: "M4 20c3.2-4.1 6.3-7 11-9.5" },
  fruit: { color: "#f17f8c", path: "M12 7c-5.3-2.7-9 1.4-8 7.1.7 4 3.8 6.4 8 4.9 4.2 1.5 7.3-.9 8-4.9 1-5.7-2.7-9.8-8-7.1Z", detail: "M12 7c-.2-2.3.8-3.8 3.2-4.7" },
  beans: { color: "#b69ae8", path: "M6.2 5.2c3.5-2.4 5.2 2.2 8.5 4.1 3.1 1.7 5.6.1 4.8 4.8-.8 4.8-5.9 7-10.4 4.4C4.3 15.8 2.5 7.7 6.2 5.2Z", detail: "M7 7c3.5-.8 4.2 3.9 8.6 6.1" },
  egg: { color: "#f2cb83", path: "M12 3.2c-3.6 0-7.1 6.4-7.1 11.1a7.1 7.1 0 0 0 14.2 0C19.1 9.6 15.6 3.2 12 3.2Z", detail: "M8.2 14.8c.2 1.4 1.3 2.5 2.8 2.8" },
  grain: { color: "#e5b55d", path: "M12 3v18M12 7c-2.8 0-4-1.6-4-3.5 2.5 0 4 1.2 4 3.5Zm0 4c-3 0-4.5-1.7-4.5-3.8 2.8 0 4.5 1.3 4.5 3.8Zm0 4c-3 0-4.5-1.7-4.5-3.8 2.8 0 4.5 1.3 4.5 3.8Zm0-8c2.8 0 4-1.6 4-3.5-2.5 0-4 1.2-4 3.5Zm0 4c3 0 4.5-1.7 4.5-3.8-2.8 0-4.5 1.3-4.5 3.8Zm0 4c3 0 4.5-1.7 4.5-3.8-2.8 0-4.5 1.3-4.5 3.8Z" },
  milk: { color: "#74c7e8", path: "M8 3h8v3l2 3v12H6V9l2-3V3Z", detail: "M8 6h8M6 10h12m-7 3h2v4h-2z" },
  herb: { color: "#55b985", path: "M12 21V9m0 4C8 13 5 11 5 7c4 0 7 2 7 6Zm0-3c0-4 2-7 6-7 0 4-2 7-6 7Zm0 8c-3.5 0-5.5-1.8-5.5-4.5 3.5 0 5.5 1.7 5.5 4.5Z" },
  jar: { color: "#d99b73", path: "M8 4h8v3l2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l2-2V4Z", detail: "M8 7h8m-9 4h10" },
  cake: { color: "#e9a1be", path: "M4 12h16v7H4v-7Zm0 0 3-4 3 4 3-4 3 4 4-4v4Z", detail: "M7 16h.1m5-.1h.1m5 .1h.1" },
  cup: { color: "#68c5c2", path: "M5 5h14l-1.5 15h-11L5 5Zm3-2h8v2H8z", detail: "M8 9h8" },
  nuts: { color: "#d69b6b", path: "M12 3c-1.4 2-5.8 3.8-6.7 8.4-.8 4.1 1.9 8.3 6.7 8.3s7.5-4.2 6.7-8.3C17.8 6.8 13.4 5 12 3Z", detail: "M12 6v11" },
  bowl: { color: "#88b7e5", path: "M3 11h18c-.8 5.5-4.2 9-9 9s-8.2-3.5-9-9Z", detail: "M5 8h14" },
  plate: { color: "#aaa1cf", path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", detail: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z" },
  flame: { color: "#f2a45e", path: "M13 2c1 4-2 5-1 8 1-1 2-2 2-4 4 3 6 7 4 11-1 3-3.5 5-7 5-4 0-7-3-7-7 0-3 2-5 4-7 0 3 1 4 2 5 1-4 1-7 3-11Z", detail: "M12 13c2 2 3 3.2 2 5a2.4 2.4 0 0 1-4 0c-1-1.8 0-3 2-5Z" },
  strength: { color: "#78bfe1", path: "M5 11V8h3V6h3v3h2V6h3v2h3v3l-2 1v3l-4 4H9l-3-3v-4l-2-1Z", detail: "M8 11h3m-2 3 3-2" },
  avocado: { color: "#79c783", path: "M12 3c-2 0-2.8 2.3-4 4.6C6.5 10.4 5 13.2 5 16a7 7 0 0 0 14 0c0-2.8-1.5-5.6-3-8.4C14.8 5.3 14 3 12 3Z", detail: "M12 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" },
  butter: { color: "#f1d36d", path: "m4 8 13-3 3 3v10l-13 2-3-3V8Z", detail: "m4 8 13 3 3-3m-10 4v6" },
  honey: { color: "#f4b65d", path: "M12 3c-2.4 3.7-6 7.3-6 11a6 6 0 0 0 12 0c0-3.7-3.6-7.3-6-11Z", detail: "M9 15c.2 1.2 1.1 2 2.5 2.2" },
  salt: { color: "#a8cee4", path: "M9 4h6v3l2 2v11H7V9l2-2V4Z", detail: "M10 4v3m4-3v3m-4 6h.1m3.9 0h.1m-4.1 3h.1m3.9 0h.1" },
  banana: { color: "#f0d26c", path: "M4 14c4.2 3.2 10.1 2.5 15-2.8l1 2C15.8 20 8.5 21.3 3 16l1-2Z", detail: "M4 14 3 12m16-.8 1.2-1" },
  bone: { color: "#e3d6c9", path: "M7 8a2.8 2.8 0 1 1 3.8-3.8l2.4 2.4 2.4-2.4A2.8 2.8 0 1 1 19.4 8l-2.4 2.4 2.4 2.4a2.8 2.8 0 1 1-3.8 3.8l-2.4-2.4-2.4 2.4A2.8 2.8 0 1 1 7 12.8l2.4-2.4L7 8Z" },
  drop: { color: "#e67f92", path: "M12 3c-2.2 3.2-6 7.4-6 11a6 6 0 0 0 12 0c0-3.6-3.8-7.8-6-11Z", detail: "M9 15c.2 1.2 1.1 2 2.5 2.2" },
  spark: { color: "#e9c66c", path: "m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" },
  shield: { color: "#7fb2e3", path: "M12 3 20 6v5c0 5.2-3.4 8.2-8 10-4.6-1.8-8-4.8-8-10V6l8-3Z", detail: "m8.5 12 2.2 2.2 4.8-5" },
  wave: { color: "#72c9d4", path: "M3 8c2.2 0 2.2-2 4.5-2S9.8 8 12 8s2.3-2 4.5-2S18.8 8 21 8v3c-2.2 0-2.2-2-4.5-2S14.3 11 12 11s-2.3-2-4.5-2S5.2 11 3 11V8Zm0 6c2.2 0 2.2-2 4.5-2s2.3 2 4.5 2 2.3-2 4.5-2 2.3 2 4.5 2v3c-2.2 0-2.2-2-4.5-2s-2.2 2-4.5 2-2.3-2-4.5-2S5.2 17 3 17v-3Z" },
  carrot: { color: "#ef9c5e", path: "m8 7 9 2-5 12-2-1-1 1-2-1 1-1-2-1 2-12Z", detail: "M10 7 7 3m5 4 2-4" },
  citrus: { color: "#f3a45e", path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", detail: "M12 5v14m-7-7h14m-12-5 10 10m0-10L7 17" },
  sun: { color: "#f3ca6d", path: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z", detail: "M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" },
  molecule: { color: "#bd9be8", path: "M7 6a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm10 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm-6-9a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z", detail: "m9 10 6 4m-3-8 3 5" },
  calendar: { color: "#c6a9ec", path: "M5 4h14a2 2 0 0 1 2 2v13H3V6a2 2 0 0 1 2-2Z", detail: "M7 2v4m10-4v4M3 9h18m-14 4h.1m4 0h.1m4 0h.1m-8 3h.1m4 0h.1m4 0h.1" },
  chart: { color: "#b69ae8", path: "M4 19V5h2v12h14v2H4Z", detail: "m8 14 3-4 3 2 4-5" },
  target: { color: "#e793a8", path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", detail: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" },
  scale: { color: "#91a9dc", path: "M4 5h16v3H4V5Zm2 3v12h12V8", detail: "M12 10l-3 4m3-4 3 4m-3-4v4" },
  person: { color: "#c5a5e8", path: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0H5Z" }
});
const FOOD_CATEGORIES = Object.freeze([
  { id: "vegetables", label: "Vegetables", icon: "leaf", subcategories: [
    { id: "base-roots", label: "Base vegetables & roots", icon: "carrot" },
    { id: "fresh-quick", label: "Fresh or quick-cook vegetables", icon: "leaf" }
  ] },
  { id: "fruit-fats", label: "Fruit & plant fats", icon: "fruit", subcategories: [
    { id: "fresh-fruit", label: "Fresh fruit", icon: "fruit" },
    { id: "citrus", label: "Citrus for juice & zest", icon: "citrus" },
    { id: "nuts-seeds-fats", label: "Nuts, seeds & plant fats", icon: "nuts" }
  ] },
  { id: "protein-sources", label: "Protein sources (plant & animal)", icon: "beans", subcategories: [
    { id: "legumes", label: "Legumes", icon: "beans" },
    { id: "plant-proteins", label: "Processed plant proteins", icon: "bowl" },
    { id: "dairy-eggs", label: "Dairy & eggs", icon: "milk" },
    { id: "fish", label: "Fish", icon: "wave" },
    { id: "red-meat", label: "Red meat", icon: "strength" },
    { id: "white-meat", label: "White meat", icon: "egg" }
  ] },
  { id: "grains-pasta", label: "Grains, pasta & starchy foods", icon: "grain", subcategories: [
    { id: "pasta-rice", label: "Pasta & rice", icon: "grain" },
    { id: "bakery-bases", label: "Bakery & ready-made bases", icon: "cake" },
    { id: "flours-grains", label: "Flours & whole grains", icon: "grain" }
  ] },
  { id: "savory-pantry", label: "Savory pantry: oils, sauces & seasonings", icon: "jar", subcategories: [
    { id: "cooking-fats", label: "Cooking fats", icon: "butter" },
    { id: "tomato-products", label: "Tomato products", icon: "fruit" },
    { id: "sauces-spreads", label: "Sauces & spreads", icon: "jar" },
    { id: "other-pantry", label: "Other pantry", icon: "plate" }
  ] },
  { id: "herbs-spices", label: "Herbs & spices", icon: "herb", subcategories: [
    { id: "fresh-dried-herbs", label: "Fresh & dried herbs", icon: "herb" },
    { id: "spices", label: "Spices", icon: "spark" }
  ] },
  { id: "sweets-treats", label: "Baking, sweeteners & treats", icon: "cake", subcategories: [
    { id: "baking", label: "Baking ingredients", icon: "honey" },
    { id: "spreads-preserves", label: "Spreads & preserves", icon: "jar" },
    { id: "candy-snacks", label: "Candy & snacks", icon: "nuts" }
  ] },
  { id: "beverages", label: "Drinks", icon: "cup", subcategories: [
    { id: "drinks", label: "Drinks", icon: "cup" }
  ] }
]);
const IDEAL_FOOD_GROUPS = window.ClaifeFoodGroups;
const FOOD_ICONS = Object.freeze(["leaf", "fruit", "beans", "egg", "grain", "milk", "herb", "jar", "cake", "cup", "nuts", "bowl", "plate"]);
const NUTRIENT_ICONS = Object.freeze({
  calories: "flame", protein: "strength", carbs: "grain", fat: "avocado", fiber: "leaf",
  saturatedFat: "butter", sugars: "honey", salt: "salt", sodium: "salt", potassium: "banana", calcium: "bone",
  iron: "drop", magnesium: "spark", zinc: "shield", iodine: "wave", selenium: "spark",
  vitaminA: "carrot", vitaminC: "citrus", vitaminD: "sun", vitaminE: "nuts",
  vitaminK: "herb", vitaminB1: "molecule", vitaminB2: "molecule", vitaminB3: "molecule",
  vitaminB6: "molecule", vitaminB12: "molecule", folate: "herb", copper: "molecule",
  omega3: "wave", omega6: "wave", ala: "wave", epa: "wave", dha: "wave", dpa: "wave"
});
const iconMarkup = (name, className = "") => {
  const icon = Object.hasOwn(APP_ICON_SHAPES, name) ? APP_ICON_SHAPES[name] : APP_ICON_SHAPES.plate;
  const detail = icon.detail
    ? `<path d="${icon.detail}" fill="none" stroke="#342e3c" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>`
    : "";
  return `<svg class="app-icon${className ? ` ${className}` : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${icon.path}" fill="${icon.color}" stroke="${icon.color}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>${detail}</svg>`;
};
document.querySelectorAll("[data-app-icon]").forEach(element => {
  element.innerHTML = iconMarkup(element.dataset.appIcon);
});
const ALLERGEN_TERMS = {
  "Gluten-containing cereals": ["gluten", "wheat", "barley", "rye", "oat"],
  Crustaceans: ["crustacean", "shrimp", "prawn", "crab", "lobster"],
  Eggs: ["egg"],
  Fish: ["fish", "anchovy", "salmon", "tuna"],
  Peanuts: ["peanut"],
  Soybeans: ["soy", "soya"],
  Milk: ["milk", "dairy", "lactose", "whey", "casein"],
  "Tree nuts": ["nut", "almond", "hazelnut", "walnut", "cashew", "pistachio", "pecan"],
  Celery: ["celery"],
  Mustard: ["mustard"],
  Sesame: ["sesame"],
  Sulphites: ["sulphite", "sulfite", "sulfur dioxide"],
  Lupin: ["lupin"],
  Molluscs: ["mollusc", "mollusk", "clam", "mussel", "oyster", "squid"]
};
const defaultProfile = () => ({
  name: "", dateOfBirth: "", age: null, sex: "", height: 165, weight: 70, target: 65, plan: "maintain", limit: 1800,
  onboardingComplete: false, biologicalSelection: "", isTrans: false, isOnHormones: false,
  hormoneType: "", hormoneRegimen: "", hormoneDosage: "", hormoneStartDate: "", monthsAtTargetHormone: 0,
  hormoneLevelsAtTarget: false, intersexProfileType: "condition", intersexCondition: "", customIntersexCondition: "",
  chromosomes: "", estradiolPgMl: null, testosteroneNgDl: null, bodyFatPercent: null,
  menstrualCycleActive: false, cycleTrackingEnabled: false, dietaryPattern: "unknown",
  bloodGroup: "", allergies: [], otherAllergies: ""
});
const fresh = () => ({
  foods: [], diary: [], walks: [], weights: [], meds: [], intakes: [], recipes: [], idealFoodGroups: [], bloodTests: [], cycleEntries: [],
  shopping: [], note: "", selectedDate: today, profile: defaultProfile()
});
let db;
let hasSavedWebData = false;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || "null");
  hasSavedWebData = Boolean(saved);
  db = { ...fresh(), ...(saved || {}), profile: { ...defaultProfile(), ...(saved?.profile || {}) } };
  db.profile.chromosomes = explicitChromosomes(db.profile);
  if (saved?.profile && !Object.hasOwn(saved.profile, "onboardingComplete")) db.profile.onboardingComplete = true;
} catch {
  db = fresh();
}
function profileWithCurrentAge(profile, asOfDate = today) {
  const age = profile.dateOfBirth
    ? ageFromDateOfBirth(profile.dateOfBirth, asOfDate)
    : profile.age == null || profile.age === "" || !Number.isFinite(Number(profile.age))
      ? null
      : Number(profile.age);
  return { ...profile, age };
}
db.profile = profileWithCurrentAge(db.profile);
function toLocalDateTime(epochMillis) {
  const date = new Date(epochMillis);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
const $ = (selector) => document.querySelector(selector);
const safe = (value) => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toast = (message) => { const el = $("#toast"); el.textContent = message; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2300); };
const byId = (id) => document.getElementById(id);
const persist = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (error) {
    console.error("Could not save Claife data to local storage.", error);
    toast("Could not save data on this device. Check available storage and try again.");
    const failure = new Error("Could not save Claife data to local storage.");
    failure.name = "LocalStorageWriteError";
    failure.cause = error;
    throw failure;
  }
  window.claifeHasLocalData = true;
  render();
};
const selectedDay = () => db.selectedDate || today;
function foodCategory(food) {
  const legacyCategories = {
    fruit: "fruit-fats", proteins: "protein-sources", dairy: "protein-sources",
    grains: "grains-pasta", condiments: "savory-pantry", herbs: "herbs-spices",
    sweets: "sweets-treats", snacks: "fruit-fats", other: "savory-pantry"
  };
  return FOOD_CATEGORIES.find(category => category.id === (legacyCategories[food?.category] || food?.category)) || FOOD_CATEGORIES[0];
}
function foodSubcategory(food) {
  const category = foodCategory(food);
  const legacySubcategories = {
    vegetables: "fresh-quick", fruit: "fresh-fruit", proteins: "legumes", dairy: "dairy-eggs",
    grains: "pasta-rice", condiments: "sauces-spreads", herbs: "fresh-dried-herbs",
    sweets: "baking", beverages: "drinks", snacks: "nuts-seeds-fats", other: "other-pantry"
  };
  const id = food?.subcategory || legacySubcategories[food?.category];
  return category.subcategories.find(subcategory => subcategory.id === id) || category.subcategories[0];
}
function idealFoodGroups() {
  const savedGroups = Array.isArray(db.idealFoodGroups) ? db.idealFoodGroups : [];
  const savedById = new Map(savedGroups.map(group => [String(group.id), group]));
  const officialGroups = IDEAL_FOOD_GROUPS.map(group => {
    const saved = savedById.get(String(group.id));
    return saved
      ? { ...group, ...saved, nutrients: { ...group.nutrients, ...(saved.nutrients || {}) } }
      : group;
  });
  const officialIds = new Set(IDEAL_FOOD_GROUPS.map(group => String(group.id)));
  return [
    ...officialGroups,
    ...savedGroups.filter(group => !officialIds.has(String(group.id)))
  ];
}
const idealFoodGroup = id => idealFoodGroups().find(group => String(group.id) === String(id));
const idealFoodGroupLabel = id => idealFoodGroup(id)?.label || "Ideal food group";
function idealFoodGroupSourceMarkup(group) {
  const source = group.source || group.originalSource?.source;
  let sourceUrl = null;
  try {
    const parsed = new URL(source);
    if (parsed.protocol === "https:" && parsed.hostname === "fdc.nal.usda.gov") sourceUrl = parsed.href;
  } catch {
    sourceUrl = null;
  }
  if (group.source && sourceUrl) {
    return `<a href="${safe(sourceUrl)}" target="_blank" rel="noopener noreferrer">${safe(group.sourceDataset)}: ${safe(group.sourceName)} (${safe(group.sourceFdcId)})</a>`;
  }
  if (group.originalSource && sourceUrl) {
    return `<span>User-edited values · original reference (values may differ): </span><a href="${safe(sourceUrl)}" target="_blank" rel="noopener noreferrer">${safe(group.originalSource.sourceDataset)}: ${safe(group.originalSource.sourceName)} (${safe(group.originalSource.sourceFdcId)})</a>`;
  }
  return `<span>${safe(group.sourceDataset || "User-defined ideal profile")}</span>`;
}
function idealFoodGroupSearchText(group) {
  return normalizedText(`${group.label} ${group.sourceName || ""}`);
}
function idealFoodAsDiaryFood(group) {
  return {
    id: `ideal-food:${group.id}`,
    name: group.label,
    category: group.category,
    subcategory: group.subcategory,
    icon: group.icon,
    density: 1,
    allergens: [],
    allergensKnown: false,
    dietaryClass: "unknown",
    nutritionSource: group.sourceDataset || "User-defined ideal profile",
    idealGroupId: group.id,
    idealSource: group.sourceDataset || "User-defined ideal profile",
    isIdealFood: true,
    portionSizes: group.portionSizes || [],
    portionSource: group.portionSource || "",
    ...group.nutrients
  };
}
function openFoodFactsUrl(food) {
  const barcode = String(food.barcode || "").replace(/\D/g, "");
  if (barcode) return `https://world.openfoodfacts.org/product/${encodeURIComponent(barcode)}`;
  const search = [food.brand, food.name].filter(Boolean).join(" ");
  return `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(search)}&search_simple=1&action=process`;
}
function openFoodFactsLink(food) {
  return `<a class="text-button open-food-facts-link" href="${safe(openFoodFactsUrl(food))}" target="_blank" rel="noopener noreferrer" aria-label="Open ${safe(food.name)} on Open Food Facts" title="Open Food Facts"><span class="open-food-facts-label">Open Food Facts</span><span class="open-food-facts-short" aria-hidden="true">OFF</span></a>`;
}
function foodIcon(food) {
  return Object.hasOwn(APP_ICON_SHAPES, food?.icon) ? food.icon : foodCategory(food).icon;
}
const foodIconMarkup = food => iconMarkup(foodIcon(food), "food-icon-svg");
function weightProjectionText(projection) {
  if (!projection) return "";
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: "long" })
    .format(new Date(`${projection.date}T12:00:00`));
  return `Estimated target date: ${date} · about ${projection.days} days at the current planned deficit.`;
}
function bmiSummaryText(weight, height, dateOfBirth, ageFallback) {
  const age = dateOfBirth ? ageFromDateOfBirth(dateOfBirth, today) : ageFallback;
  const bmi = bodyMassIndex(weight, height, age);
  if (bmi.value == null) return "Enter height and weight to calculate BMI.";
  return `BMI ${bmi.value} · ${bmi.category || "Adult reference ranges are not applied"}. BMI is a screening measure, not a diagnosis.`;
}
function updateProfileBmiPreview(form = $("#profile-form")) {
  if (!form) return;
  $("#profile-bmi-preview").textContent = bmiSummaryText(
    form.elements.weight.value, form.elements.height.value,
    form.elements.dateOfBirth.value, null
  );
}
function nutrientFieldsMarkup() {
  return NUTRIENTS.filter(nutrient => ["other", "mineral", "vitamin"].includes(nutrient.group))
    .map(nutrient => `<label>${safe(nutrient.label)} (${safe(nutrient.unit)}/100 g)<input name="nutrient-${safe(nutrient.key)}" type="number" min="0" step="any"></label>`)
    .join("");
}
function updateFoodSubcategoryOptions(selectedId = "") {
  const form = $("#food-form");
  const category = FOOD_CATEGORIES.find(item => item.id === form.elements.category.value) || FOOD_CATEGORIES[0];
  form.elements.subcategory.innerHTML = category.subcategories.map(subcategory =>
    `<option value="${safe(subcategory.id)}">${safe(subcategory.label)}</option>`
  ).join("");
  form.elements.subcategory.value = category.subcategories.some(item => item.id === selectedId)
    ? selectedId
    : category.subcategories[0].id;
  $("#food-category-icon").innerHTML = iconMarkup(category.icon);
  const subcategory = category.subcategories.find(item => item.id === form.elements.subcategory.value);
  $("#food-subcategory-icon").innerHTML = iconMarkup(subcategory.icon);
}
function renderFoodTaxonomyFields() {
  const form = $("#food-form");
  form.elements.category.innerHTML = `<option value="" selected disabled>Choose a category</option>${FOOD_CATEGORIES.map(category =>
    `<option value="${safe(category.id)}">${safe(category.label)}</option>`
  ).join("")}`;
  updateFoodGroupOptions();
  updateFoodSubcategoryOptions(form.elements.subcategory.value);
}
function updateFoodGroupOptions(selectedId = "") {
  const form = $("#food-form");
  const categoryId = form.elements.category.value;
  const groups = idealFoodGroups().filter(group => group.category === categoryId);
  form.elements.idealGroupId.innerHTML = `<option value="">No ideal group</option>${groups.map(group =>
    `<option value="${safe(group.id)}">${safe(group.label)}</option>`
  ).join("")}`;
  form.elements.idealGroupId.value = groups.some(group => String(group.id) === String(selectedId)) ? selectedId : "";
}
function foodFormNutrientField(form, key) {
  const name = ["calories", "protein", "carbs", "fat", "fiber"].includes(key)
    ? key
    : `nutrient-${key}`;
  return form.elements.namedItem(name);
}
function foodFormNutrients(form) {
  return Object.fromEntries(NUTRIENTS.map(nutrient => {
    const value = foodFormNutrientField(form, nutrient.key)?.value;
    return [nutrient.key, value == null || value === "" ? null : Number(value)];
  }));
}
function renderFoodGroupSummary(form) {
  const group = idealFoodGroup(form.elements.idealGroupId.value);
  const summary = $("#food-group-summary");
  if (!group) {
    summary.innerHTML = `<p class="muted">Choose an ideal food group in this category to fill blank nutrient fields. Existing product values are never overwritten.</p>`;
    return;
  }
  const inherited = [...foodEditorInheritedNutrients].map(key => NUTRIENTS.find(item => item.key === key)?.label).filter(Boolean);
  summary.innerHTML = `<p>${iconMarkup(group.icon)} <strong>${safe(group.label)}</strong></p><p class="muted">${inherited.length
    ? `Using ${inherited.join(", ")} from this ideal profile where the brand did not report a value.`
    : "No group values were needed; product-reported values are retained."}</p>${idealFoodGroupSourceMarkup(group)}`;
}
function applyFoodGroupToForm(form, group) {
  for (const key of foodEditorInheritedNutrients) {
    const field = foodFormNutrientField(form, key);
    if (field) field.value = "";
  }
  foodEditorInheritedNutrients.clear();
  if (!group) {
    form.elements.idealSource.value = "";
    renderFoodGroupSummary(form);
    return;
  }
  form.elements.category.value = group.category;
  updateFoodGroupOptions(group.id);
  updateFoodSubcategoryOptions(group.subcategory);
  form.elements.idealSource.value = group.sourceFdcId
    ? `${group.sourceDataset} · FDC ${group.sourceFdcId}`
    : group.sourceDataset || "User-defined ideal profile";
  const fallback = window.ClaifeDomain.applyIdealFoodFallback(foodFormNutrients(form), group);
  for (const key of fallback.inheritedNutrients) {
    const field = foodFormNutrientField(form, key);
    if (field && field.value === "") field.value = String(fallback[key]);
    foodEditorInheritedNutrients.add(key);
  }
  renderFoodGroupSummary(form);
}
function scaledNutrients(food, factor) {
  return Object.fromEntries(NUTRIENTS.filter(nutrient => nutrient.group !== "energy").map(nutrient => {
    const value = food[nutrient.key];
    return [nutrient.key, value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value) * factor];
  }));
}
function foodDiaryEntry(food, grams, meal, mealStartTime, mealEndTime) {
  const factor = grams / 100;
  return {
    ...food, id: crypto.randomUUID(), foodId: food.id, date: selectedDay(), meal, grams,
    calories: food.calories == null ? null : Number(food.calories) * factor,
    ...scaledNutrients(food, factor),
    mealStartTime, mealEndTime
  };
}
function recipeDiaryEntry(recipe, grams, meal, mealStartTime, mealEndTime, ingredientAmounts = null) {
  const portion = grams / (recipe.totalWeightGrams || 100);
  const ingredients = (recipe.ingredients || []).map((item, ingredientIndex) => {
    const food = db.foods.find(savedFood => String(savedFood.id) === String(item.foodId)) || item.foodSnapshot || {};
    const quantity = ingredientAmounts?.[ingredientIndex] ?? Number(item.grams) * portion;
    return {
      foodId: item.foodId,
      name: food.name || item.foodName || item.foodSnapshot?.name || "Food",
      grams: quantity,
      nutrients: Object.fromEntries(NUTRIENTS.map(nutrient => {
        const value = food[nutrient.key];
        const fallback = recipe[nutrient.key] == null || !(recipe.totalWeightGrams > 0)
          ? null
          : Number(recipe[nutrient.key]) * quantity / recipe.totalWeightGrams;
        return [nutrient.key, value == null || value === "" || !Number.isFinite(Number(value))
          ? fallback
          : Number(value) * quantity / 100];
      }))
    };
  });
  const totals = ingredients.length
    ? Object.fromEntries(NUTRIENTS.map(nutrient => [
      nutrient.key,
      ingredients.some(item => item.nutrients[nutrient.key] == null)
        ? null
        : ingredients.reduce((sum, item) => sum + item.nutrients[nutrient.key], 0)
    ]))
    : Object.fromEntries(NUTRIENTS.map(nutrient => {
      const value = recipe[nutrient.key];
      return [nutrient.key, value == null || value === "" || !Number.isFinite(Number(value) * portion)
        ? null
        : Number(value) * portion];
    }));
  return {
    id: crypto.randomUUID(), name: recipe.name, recipeName: recipe.name, isRecipeLog: true,
    ingredients, meal, date: selectedDay(), grams: ingredients.length
      ? ingredients.reduce((sum, item) => sum + item.grams, 0)
      : grams,
    ...totals, mealStartTime, mealEndTime
  };
}
function nutrientCompleteness(food) {
  const values = analyzeNutrients([food]);
  return `${values.filter(item => item.knownCount).length}/${values.length} nutrients recorded`;
}
function normalizedText(value) {
  return String(value || "").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function profileAllergenNames() {
  const chosen = Array.isArray(db.profile.allergies) ? db.profile.allergies : [];
  return [...chosen, ...(db.profile.otherAllergies ? [db.profile.otherAllergies] : [])];
}
function foodWarnings(food) {
  const warnings = [];
  const profileAllergies = profileAllergenNames();
  const foodAllergenText = normalizedText([
    ...(Array.isArray(food.allergens) ? food.allergens : [food.allergens || ""]),
    food.ingredientsText || ""
  ].join(" "));
  if (profileAllergies.length) {
    if (!food.allergensKnown || !foodAllergenText.trim()) {
      warnings.push("Allergen information is missing or incomplete. This app cannot confirm food safety.");
    } else {
      const matches = profileAllergies.filter(allergen => {
        const terms = ALLERGEN_TERMS[allergen] || [allergen];
        return terms.some(term => foodAllergenText.includes(normalizedText(term)));
      });
      if (matches.length) warnings.push(`Possible match for your recorded allergy: ${matches.join(", ")}.`);
      else warnings.push("No direct allergen match was found, but food/allergen data may be incomplete.");
    }
  }
  const pattern = db.profile.dietaryPattern;
  if (pattern === "vegan" && food.dietaryClass !== "vegan") {
    warnings.push(food.dietaryClass === "unknown"
      ? "Vegan status is not verified for this food."
      : "This food is not marked as vegan.");
  }
  if (pattern === "vegetarian" && ["unknown", "meat-fish", "animal-products"].includes(food.dietaryClass)) {
    warnings.push(food.dietaryClass === "unknown"
      ? "Vegetarian status is not verified for this food."
      : food.dietaryClass === "meat-fish"
        ? "This food is marked as containing meat or fish."
        : "This food is marked as containing animal products that may not be vegetarian.");
  }
  return warnings;
}
function confirmFoodUse(foods) {
  const warnings = [...new Set(foods.flatMap(food => foodWarnings(food)))];
  return !warnings.length || window.confirm(`${warnings.join("\n\n")}\n\nAlways verify the package label and ingredient list. Continue anyway?`);
}
window.claifeHasLocalData = hasSavedWebData;
let pendingFood = null;
let pendingRecipe = null;
let recipePortionCount = 1;
let recipeDraft = [];
let editingFoodId = null;
let foodEditorReturnsToPicker = false;
let foodEditorNextAction = null;
let foodEditorInheritedNutrients = new Set();
let activeFoodCategory = "all";
let activeFoodSubcategory = "all";
let activeIdealFoodCategory = "all";
let editingIdealFoodGroupId = null;
let returnToIdealFoodManager = false;
let activeDiaryEntryId = null;
let activeWalkId = null;
let mealDraft = [];
const expandedMeals = new Set();
let barcodeStream = null;
let onboardingStep = 0;
let onboardingDraft = { ...defaultProfile(), ...db.profile };
function energy(day = selectedDay(), profile = db.profile) {
  const p = profileWithCurrentAge(profile);
  const clinical = clinicalEstimate(p);
  const bmr = clinical.bmr;
  const selectedDate = new Date(`${day}T12:00:00`).getTime();
  const recent = db.walks.filter(w => {
    const ageInDays = (selectedDate - new Date(`${w.date}T12:00:00`).getTime()) / 86400000;
    return ageInDays >= 0 && ageInDays < 7;
  });
  const activity = walkingActivitySummary(db.walks, day);
  const recentWalkCalories = recent.reduce((sum, walk) =>
    sum + (Number.isFinite(Number(walk.calories)) ? Number(walk.calories) : 0), 0);
  const tdee = bmr == null ? null : Math.round(bmr * 1.2 + recentWalkCalories / 7);
  const calorieGoal = dailyCalorieTarget(p, tdee);
  let currentTdee = tdee, currentGoal = calorieGoal;
  if (day !== today) {
    const currentTimestamp = new Date(`${today}T12:00:00`).getTime();
    const currentWalkCalories = db.walks.filter(walk => {
      const ageInDays = (currentTimestamp - new Date(`${walk.date}T12:00:00`).getTime()) / 86400000;
      return ageInDays >= 0 && ageInDays < 7;
    }).reduce((sum, walk) => sum + (Number.isFinite(Number(walk.calories)) ? Number(walk.calories) : 0), 0);
    currentTdee = bmr == null ? null : Math.round(bmr * 1.2 + currentWalkCalories / 7);
    currentGoal = dailyCalorieTarget(p, currentTdee);
  }
  const projection = projectWeightGoal(p, currentTdee, currentGoal.calories, today, currentGoal.mode);
  return {
    bmr, tdee, goal: calorieGoal.calories, goalMode: calorieGoal.mode,
    goalWarning: calorieGoal.warning, projection, activity: activity.label, minutes: activity.minutes
  };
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
  const currentProfile = profileWithCurrentAge(profile);
  const estimate = clinicalBmrEstimate(currentProfile);
  const months = monthsOnHormones(currentProfile);
  const referenceProfile = estimate.formula === "Katch–McArdle"
    ? "Body-fat equation (no sex coefficient)"
    : currentProfile.sex === "female" ? "Female Mifflin coefficient"
      : currentProfile.sex === "male" ? "Male Mifflin coefficient" : "Not selected";
  return { ...estimate, referenceProfile, months };
}
function walkCalories(weight, distance, duration, elevation) {
  return walkingCalories(weight, distance, duration, elevation);
}
function updateWalkEstimatePreview() {
  const form = $("#walk-form");
  const distance = form.elements.distance.value;
  if (!distance) {
    $("#walk-estimate-preview").textContent = "Enter a distance to preview the estimated time and climb.";
    return;
  }
  try {
    const estimate = walkingSessionEstimate(distance, form.elements.duration.value, form.elements.slope.value);
    $("#walk-estimate-preview").textContent = `${estimate.durationEstimated ? "Estimated" : "Recorded"} duration: ${Math.round(estimate.durationMinutes)} min · estimated climb: ${estimate.elevationGainMeters} m.`;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    $("#walk-estimate-preview").textContent = "Enter a positive distance and duration, and a slope from 0 to 20%.";
  }
}
function openWalkEditor(walk = null) {
  const form = $("#walk-form");
  form.reset();
  activeWalkId = walk ? String(walk.id) : null;
  byId("walk-dialog-title").textContent = walk ? "Edit walk" : "Log a walk";
  byId("save-walk").textContent = walk ? "Save changes" : "Save activity";
  byId("delete-walk").hidden = !walk;
  form.elements.date.value = walk?.date || selectedDay();
  if (walk) {
    form.elements.distance.value = walk.distance ?? "";
    form.elements.duration.value = walk.durationEstimated ? "" : walk.duration ?? "";
    form.elements.slope.value = walk.slope ?? 0.5;
    form.elements.steps.value = walk.steps ?? 0;
  }
  updateWalkEstimatePreview();
  showDialog(byId("walk-dialog"));
}
function renderDayStrip() {
  const strip = $("#day-strip");
  if (!strip) return;
  const selectedDate = new Date(`${selectedDay()}T12:00:00`);
  $("#calendar-month-label").textContent = new Intl.DateTimeFormat(undefined, {
    month: "long", year: "numeric"
  }).format(selectedDate);
  const dates = Array.from({ length: 7 }, (_, index) => {
    const value = new Date(selectedDate);
    value.setDate(value.getDate() + index - 3);
    const date = dateKey(value);
    const selected = date === selectedDay();
    const label = new Intl.DateTimeFormat(undefined, {
      weekday: "long", month: "long", day: "numeric", year: "numeric"
    }).format(value);
    return { date, value, selected, label };
  });
  const range = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  $("#calendar-position-label").textContent = `${range.format(dates[0].value)} – ${range.format(dates[6].value)}`;
  strip.innerHTML = dates.map(({ date, value, selected, label }) =>
    `<button class="day-chip${selected ? " selected" : ""}" data-day="${date}" aria-label="${label}" aria-pressed="${selected}" ${date === today ? 'aria-current="date"' : ""}><small>${new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(value)}</small><b>${value.getDate()}</b></button>`
  ).join("");
}
function renderFoodPicker() {
  const query = normalizedText($("#food-picker-search")?.value.trim() || "");
  const matchingFoods = db.foods.filter(food => normalizedText(food.name).includes(query));
  const matchingIdealSearch = idealFoodGroups().filter(group =>
    !query || idealFoodGroupSearchText(group).includes(query)
  );
  const matchingIdealGroups = matchingIdealSearch.filter(group =>
    (query || activeFoodCategory !== "all") &&
    (activeFoodCategory === "all" || group.category === activeFoodCategory) &&
    (activeFoodSubcategory === "all" || group.subcategory === activeFoodSubcategory)
  );
  const categoryCounts = new Map(FOOD_CATEGORIES.map(category => [
    category.id,
    matchingFoods.filter(food => foodCategory(food).id === category.id).length +
      matchingIdealSearch.filter(group => group.category === category.id).length
  ]));
  $("#food-browser-categories").innerHTML = [
    `<button type="button" class="food-category-filter${activeFoodCategory === "all" ? " selected" : ""}" data-food-category-filter="all" aria-pressed="${activeFoodCategory === "all"}">All <small>${matchingFoods.length + matchingIdealSearch.length}</small></button>`,
    ...FOOD_CATEGORIES.map(category => `<button type="button" class="food-category-filter${activeFoodCategory === category.id ? " selected" : ""}" data-food-category-filter="${category.id}" aria-pressed="${activeFoodCategory === category.id}">${iconMarkup(category.icon)}${safe(category.label)} <small>${categoryCounts.get(category.id)}</small></button>`)
  ].join("");
  const selectedCategory = FOOD_CATEGORIES.find(category => category.id === activeFoodCategory);
  const subcategoryFilters = selectedCategory
    ? `<div class="food-subcategory-filters" role="group" aria-label="${safe(selectedCategory.label)} subcategories"><button type="button" class="food-subcategory-filter${activeFoodSubcategory === "all" ? " selected" : ""}" data-food-subcategory-filter="all" aria-pressed="${activeFoodSubcategory === "all"}">All</button>${selectedCategory.subcategories.map(subcategory => {
      const count = matchingFoods.filter(food =>
        foodCategory(food).id === selectedCategory.id && foodSubcategory(food).id === subcategory.id
      ).length + matchingIdealSearch.filter(group =>
        group.category === selectedCategory.id && group.subcategory === subcategory.id
      ).length;
      return `<button type="button" class="food-subcategory-filter${activeFoodSubcategory === subcategory.id ? " selected" : ""}" data-food-subcategory-filter="${subcategory.id}" aria-pressed="${activeFoodSubcategory === subcategory.id}">${iconMarkup(subcategory.icon)}${safe(subcategory.label)} <small>${count}</small></button>`;
    }).join("")}</div>`
    : "";
  byId("food-browser-subcategories").innerHTML = subcategoryFilters;
  const foodsToShow = activeFoodCategory === "all"
    ? matchingFoods
    : matchingFoods.filter(food => foodCategory(food).id === activeFoodCategory &&
      (activeFoodSubcategory === "all" || foodSubcategory(food).id === activeFoodSubcategory));
  const foodGroups = FOOD_CATEGORIES.map(category => {
    const foods = foodsToShow.filter(food => foodCategory(food).id === category.id);
    if (!foods.length) return "";
    const subcategorySections = category.subcategories.map(subcategory => {
      const subcategoryFoods = foods.filter(food => foodSubcategory(food).id === subcategory.id);
      if (!subcategoryFoods.length) return "";
      return `<div class="food-subcategory-section"><h4>${iconMarkup(subcategory.icon)}${safe(subcategory.label)}<small>${subcategoryFoods.length}</small></h4><div class="stack">${subcategoryFoods.map(food => `<article class="entry food-browser-item">${foodIconMarkup(food)}<div class="entry-body"><strong>${safe(food.name)}</strong><small>${food.calories == null ? "Energy not reported" : `${Math.round(food.calories)} kcal / 100 g`} · ${nutrientCompleteness(food)}${food.brand ? ` · ${safe(food.brand)}` : ""}${food.idealGroupId ? ` · ${safe(idealFoodGroupLabel(food.idealGroupId))} reference group` : ""}${food.inheritedNutrients?.length ? ` · ${food.inheritedNutrients.length} values from group` : ""}${food.nutritionSource ? ` · ${safe(food.nutritionSource)}` : ""}${food.barcode ? ` · GTIN ${safe(food.barcode)}` : ""}</small></div><div class="food-actions">${openFoodFactsLink(food)}<button type="button" class="text-button" data-edit-food="${safe(food.id)}" aria-label="Edit ${safe(food.name)}">Edit</button><button type="button" class="remove" data-delete-food="${safe(food.id)}" aria-label="Delete ${safe(food.name)}">×</button><button type="button" class="text-button" data-select-food="${safe(food.id)}" aria-label="Add ${safe(food.name)} to diary">＋</button></div></article>`).join("")}</div></div>`;
    }).join("");
    return `<section class="food-category-section" aria-labelledby="food-category-${category.id}"><h3 id="food-category-${category.id}">${iconMarkup(category.icon)}${safe(category.label)}<small>${foods.length}</small></h3>${subcategorySections}</section>`;
  }).join("");
  const matchingRecipes = activeFoodCategory === "all"
    ? db.recipes.filter(recipe => normalizedText(recipe.name).includes(query))
    : [];
  const recipeGroup = matchingRecipes.length
    ? `<section class="food-category-section"><h3>${iconMarkup("bowl")}Recipes<small>${matchingRecipes.length}</small></h3><div class="stack">${matchingRecipes.map(recipe => `<article class="entry food-browser-item">${iconMarkup("bowl", "food-icon-svg")}<div class="entry-body"><strong>${safe(recipe.name)}</strong><small>${recipe.calories == null ? "Energy not reported" : `${Math.round(recipe.calories * 100 / Math.max(1, recipe.totalWeightGrams || 100))} kcal / 100 g`} · Recipe</small></div><button type="button" class="text-button" data-select-recipe="${safe(recipe.id)}" aria-label="Add recipe ${safe(recipe.name)} to diary">＋</button></article>`).join("")}</div></section>`
    : "";
  const idealGroupResults = matchingIdealGroups.length
    ? `<section class="food-category-section"><h3>${iconMarkup("plate")}Ideal foods<small>${matchingIdealGroups.length}</small></h3><div class="stack">${matchingIdealGroups.map(group => `<article class="entry food-browser-item ideal-food-item"><span class="ideal-food-icon">${iconMarkup(group.icon)}</span><div class="entry-body"><strong>${safe(group.label)}</strong><small>${safe(FOOD_CATEGORIES.find(category => category.id === group.category)?.label || "Food")} · Ideal profile · ${group.nutrients.calories == null ? "Energy not reported" : `${Math.round(group.nutrients.calories)} kcal / 100 g`} · ${safe(group.sourceDataset || "User-defined profile")}</small></div><button type="button" class="text-button" data-select-ideal-group="${safe(group.id)}" aria-label="Add ideal ${safe(group.label)} to diary">＋</button></article>`).join("")}</div></section>`
    : "";
  const idealSearchHint = !query && activeFoodCategory === "all"
    ? `<p class="muted">Search for an ideal food or choose a category to browse the ideal profiles.</p>`
    : "";
  const results = `${idealSearchHint}${foodGroups}${idealGroupResults}${recipeGroup}`;
  $("#food-picker-results").innerHTML = results || `<p class="muted">${db.foods.length || db.recipes.length || idealFoodGroups().length ? "No matching foods, ideal foods, or recipes." : "Create a food, build a recipe, or scan a package."}</p>`;
}
function renderIdealFoodManager() {
  const query = normalizedText($("#ideal-food-manager-search").value.trim());
  const groups = idealFoodGroups().filter(group =>
    (!query || idealFoodGroupSearchText(group).includes(query)) &&
    (activeIdealFoodCategory === "all" || group.category === activeIdealFoodCategory)
  );
  byId("ideal-food-manager-categories").innerHTML = [
    `<button type="button" class="food-category-filter${activeIdealFoodCategory === "all" ? " selected" : ""}" data-ideal-category-filter="all" aria-pressed="${activeIdealFoodCategory === "all"}">All <small>${idealFoodGroups().length}</small></button>`,
    ...FOOD_CATEGORIES.map(category => {
      const count = idealFoodGroups().filter(group => group.category === category.id).length;
      return `<button type="button" class="food-category-filter${activeIdealFoodCategory === category.id ? " selected" : ""}" data-ideal-category-filter="${safe(category.id)}" aria-pressed="${activeIdealFoodCategory === category.id}">${iconMarkup(category.icon)}${safe(category.label)} <small>${count}</small></button>`;
    })
  ].join("");
  byId("ideal-food-manager-results").innerHTML = groups.length
    ? groups.map(group => {
      const isOfficial = IDEAL_FOOD_GROUPS.some(item => item.id === group.id);
      const provenance = isOfficial && !group.originalSource
        ? group.sourceDataset
        : group.originalSource ? "User-edited profile" : "User-defined profile";
      return `<article class="entry ideal-food-row"><span class="ideal-food-icon">${iconMarkup(group.icon)}</span><div class="entry-body"><strong>${safe(group.label)}</strong><small>${safe(group.nutrients.calories == null ? "Energy not reported" : `${Math.round(group.nutrients.calories)} kcal / 100 g`)} · ${safe(provenance)}</small></div><div class="food-actions"><button type="button" class="text-button" data-edit-ideal-food="${safe(group.id)}" aria-label="Edit ideal ${safe(group.label)}">Edit</button><button type="button" class="text-button" data-select-ideal-group="${safe(group.id)}" aria-label="Add ideal ${safe(group.label)} to diary">Add</button></div></article>`;
    }).join("")
    : `<p class="muted">No ideal foods match this search.</p>`;
}
function openIdealFoodManager() {
  renderIdealFoodManager();
  showDialog(byId("ideal-food-manager-dialog"));
}
function mealDraftSource(draft) {
  return draft.kind === "food"
    ? db.foods.find(food => String(food.id) === draft.id)
    : db.recipes.find(recipe => String(recipe.id) === draft.id);
}
function updateMealSaveButton() {
  $("#save-meal").disabled = !mealDraft.length || mealDraft.some(item =>
    !Number.isFinite(Number(item.grams)) || Number(item.grams) <= 0
  );
}
function renderMealBuilderFoods() {
  const query = normalizedText($("#meal-food-search").value.trim());
  const foods = db.foods.filter(food => normalizedText(food.name).includes(query));
  const recipes = db.recipes.filter(recipe => normalizedText(recipe.name).includes(query));
  const foodMarkup = foods.map(food => `<article class="entry meal-food-choice">${foodIconMarkup(food)}<div class="entry-body"><strong>${safe(food.name)}</strong><small>${safe(foodCategory(food).label)} · ${food.calories == null ? "Energy not reported" : `${Math.round(food.calories)} kcal / 100 g`}</small></div><button type="button" class="button meal-add-button" data-meal-add-kind="food" data-meal-add-id="${safe(food.id)}" aria-label="Add ${safe(food.name)} to this meal">Add</button></article>`).join("");
  const recipeMarkup = recipes.map(recipe => `<article class="entry meal-food-choice">${iconMarkup("bowl", "food-icon-svg")}<div class="entry-body"><strong>${safe(recipe.name)}</strong><small>Recipe · ${recipe.calories == null ? "Energy not reported" : `${Math.round(recipe.calories * 100 / Math.max(1, recipe.totalWeightGrams || 100))} kcal / 100 g`}</small></div><button type="button" class="button meal-add-button" data-meal-add-kind="recipe" data-meal-add-id="${safe(recipe.id)}" aria-label="Add ${safe(recipe.name)} to this meal">Add</button></article>`).join("");
  $("#meal-food-picker").innerHTML = foodMarkup + recipeMarkup ||
    `<p class="muted">No matching saved foods or recipes. Add foods to your library first.</p>`;
}
function renderMealDraft() {
  $("#meal-draft").innerHTML = mealDraft.map((draft, index) => {
    const source = mealDraftSource(draft);
    if (!source) return "";
    const name = source.name || "Food";
    return `<article class="entry meal-draft-item"><div class="entry-body"><strong>${safe(name)}</strong><small>${draft.kind === "recipe" ? "Recipe" : safe(foodCategory(source).label)}</small></div><label>Amount (g)<input data-meal-grams="${index}" type="number" min=".1" step="any" value="${safe(draft.grams)}" aria-label="Amount of ${safe(name)} in grams"></label><button type="button" class="remove" data-meal-remove="${index}" aria-label="Remove ${safe(name)} from meal">×</button></article>`;
  }).join("") || `<p class="muted">Added items will appear here. Set an amount for each food before saving.</p>`;
  updateMealSaveButton();
}
function startMealBuilder() {
  byId("food-picker-dialog").close();
  mealDraft = [];
  $("#meal-builder-form").reset();
  $("#meal-builder-form").elements.meal.value = "Lunch";
  renderMealBuilderFoods();
  renderMealDraft();
  showDialog(byId("meal-builder-dialog"));
}
function renderDiary(logs) {
  const walks = db.walks.filter(walk => walk.date === selectedDay());
  if (!logs.length && !walks.length) return `<article class="compact muted">Nothing logged for this day yet. Use + Food to add an item.</article>`;
  const grouped = new Map();
  for (const entry of logs) {
    const meal = String(entry.meal || "Other");
    if (!grouped.has(meal)) grouped.set(meal, []);
    grouped.get(meal).push(entry);
  }
  const mealOrder = ["Breakfast", "Lunch", "Dinner", "Snack"];
  const foodDiaryMarkup = [...grouped.entries()]
    .sort(([left], [right]) => {
      const leftIndex = mealOrder.indexOf(left), rightIndex = mealOrder.indexOf(right);
      return (leftIndex < 0 ? mealOrder.length : leftIndex) -
        (rightIndex < 0 ? mealOrder.length : rightIndex) || left.localeCompare(right);
    })
    .map(([meal, entries]) => {
      const energy = analyzeNutrients(entries).find(item => item.key === "calories");
      const energySummary = energy.total == null
        ? "Energy not reported"
        : `${Math.round(energy.total)} kcal${energy.knownCount < entries.length ? " · some values unknown" : ""}`;
      const expanded = expandedMeals.has(meal) ? " open" : "";
      const mealStartTime = entries.find(entry => entry.mealStartTime)?.mealStartTime || "";
      return `<details class="meal-group"${expanded} data-meal-group="${safe(meal)}"><summary><span class="meal-group-title">${safe(meal)}</span><span class="meal-group-meta">${entries.length} ${entries.length === 1 ? "food" : "foods"} · ${safe(energySummary)}</span></summary><div class="meal-group-tools"><label>Meal time<input type="time" data-meal-time="${safe(meal)}" value="${safe(mealStartTime)}" aria-label="Set ${safe(meal)} time"></label><button type="button" class="text-button" data-delete-meal="${safe(meal)}">Delete meal</button></div><div class="stack meal-items">${entries.map(entry => {
        const times = entry.mealStartTime || entry.mealEndTime ? ` · ${entry.mealStartTime || "—"}–${entry.mealEndTime || "—"}` : "";
        if (entry.isRecipeLog || entry.recipeName) {
          const ingredientRows = (entry.ingredients || []).map(ingredient =>
            `<div class="recipe-ingredient-row"><span>${safe(ingredient.name)}</span><small>${formatGrams(Number(ingredient.grams) || 0)} g</small></div>`
          ).join("");
          return `<article class="entry recipe-diary-entry"><details class="recipe-diary-details"><summary><span class="entry-body"><strong>${safe(entry.recipeName || entry.name)}</strong><small>${formatGrams(Number(entry.grams) || 0)} g · ${entry.calories == null ? "Energy not reported" : `${Math.round(entry.calories)} kcal`}${times}</small></span></summary>${ingredientRows ? `<div class="recipe-ingredient-list">${ingredientRows}</div>` : `<p class="muted">Ingredient details are not available for this saved entry.</p>`}</details><button type="button" class="text-button" data-edit-log="${safe(entry.id)}" aria-label="Edit ${safe(entry.name)} quantity">Edit</button></article>`;
        }
        return `<button type="button" class="entry diary-item" data-edit-log="${safe(entry.id)}" aria-label="Review ${safe(entry.name)}, ${safe(entry.grams)} grams"><span class="entry-body"><strong>${safe(entry.name)}</strong><small>${safe(entry.grams)} g · ${entry.calories == null ? "Energy not reported" : `${Math.round(entry.calories)} kcal`}${times}</small></span><span class="diary-item-chevron" aria-hidden="true">›</span></button>`;
      }).join("")}</div></details>`;
    }).join("");
  const walkEntries = walks.length
    ? `<div class="section-heading walk-diary-heading"><h3>Walks</h3></div>${walks.map(walk =>
      `<article class="entry walk-diary-item"><div class="entry-body"><strong>Walk · ${safe(walk.distance)} km</strong><small>${Math.round(Number(walk.duration) || 0)} min${walk.durationEstimated ? " estimated" : ""} · ${Math.round(Number(walk.calories) || 0)} kcal${walk.steps ? ` · ${safe(walk.steps)} steps` : ""}</small></div><div class="entry-actions"><button type="button" class="text-button" data-edit-walk="${safe(walk.id)}" aria-label="Edit walk ${safe(walk.distance)} km">Edit</button><button type="button" class="remove" data-delete-walk="${safe(walk.id)}" aria-label="Delete walk ${safe(walk.distance)} km">×</button></div></article>`
    ).join("")}`
    : "";
  return `${logs.length ? foodDiaryMarkup : ""}${walkEntries}`;
}
function nutrientInfoButton(nutrient) {
  const icon = NUTRIENT_ICONS[nutrient.key] || "molecule";
  return `<button type="button" class="nutrient-icon-button" data-nutrient-info="${safe(nutrient.key)}" aria-label="Learn about ${safe(nutrient.label)}" aria-haspopup="dialog"><span class="nutrient-icon">${iconMarkup(icon)}</span></button>`;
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
         : `${select("Chromosomes", "chromosomes", [["", "Not specified"], ["XX", "XX"], ["XY", "XY"]])}${toggle("Hormone therapy", "isOnHormones")}`}`
    : ["M", "F"].includes(profile.biologicalSelection)
      ? `${toggle("Trans", "isTrans")}${profile.isTrans ? toggle("Hormone therapy (GAHT / HRT)", "isOnHormones") : ""}`
      : `<p class="muted">Not selected. You can leave this information blank; it is not used to calculate energy estimates.</p>`;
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
    <p class="muted">BMR estimate: ${estimate.bmr == null ? "not calculated" : `${estimate.bmr} kcal/day`} · ${estimate.formula || "no equation"} · ${estimate.referenceProfile}. ${estimate.reason || "This population estimate is not a clinical measurement."} Trans status and hormone therapy do not determine chromosomes or equation coefficients; no iron target or hormone-based reference range is inferred.</p>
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
      db.profile.chromosomes = explicitChromosomes(db.profile);
      selector = `[data-bio="${target.dataset.bio}"]`;
    }
    else if (target.matches("[data-clinical-field]")) {
      const key = target.dataset.clinicalField;
      db.profile[key] = target.type === "checkbox" ? target.checked :
        target.type === "number" ? (target.value === "" ? null : Number(target.value)) : target.value;
      db.profile.chromosomes = explicitChromosomes(db.profile);
      selector = `[data-clinical-field="${key}"]`;
    } else return;
    localStorage.setItem(KEY, JSON.stringify(db));
    render();
    requestAnimationFrame(() => root.querySelector(selector)?.focus({ preventScroll: true }));
  };
  root.onchange = event => saveField(event.target);
  root.onclick = event => { if (event.target.matches("[data-bio]")) saveField(event.target); };
}
function renderHealthProfile() {
  const root = $("#health-profile-fields");
  if (!root) return;
  const selected = new Set(Array.isArray(db.profile.allergies) ? db.profile.allergies : []);
  const allergySummary = selected.size || db.profile.otherAllergies
    ? `Allergies and sensitivities (${selected.size + (db.profile.otherAllergies ? 1 : 0)})`
    : "Allergies and sensitivities (optional)";
  root.innerHTML = `<label>Dietary pattern<select data-health-field="dietaryPattern">
      ${[["unknown", "Not specified"], ["omnivore", "No restriction"], ["vegetarian", "Vegetarian"], ["vegan", "Vegan"]].map(([value, label]) => `<option value="${value}" ${db.profile.dietaryPattern === value ? "selected" : ""}>${label}</option>`).join("")}
    </select></label>
    <label>Blood group (optional; self-reported)<select data-health-field="bloodGroup">
      ${["", "A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"].map(value => `<option value="${value}" ${db.profile.bloodGroup === value ? "selected" : ""}>${value || "Not recorded"}</option>`).join("")}
    </select></label>
    <details class="optional-details allergy-details"${selected.size || db.profile.otherAllergies ? " open" : ""}><summary>${safe(allergySummary)}</summary><fieldset class="allergen-options"><legend>Known food allergies (optional)</legend><div class="form-grid">
      ${COMMON_ALLERGENS.map(name => `<label class="check-row"><input type="checkbox" data-allergy="${safe(name)}" ${selected.has(name) ? "checked" : ""}>${safe(name)}</label>`).join("")}
    </div></fieldset>
    <label>Other allergy details<input data-health-field="otherAllergies" value="${safe(db.profile.otherAllergies || "")}" maxlength="300" placeholder="Describe other allergies"></label></details>`;
  root.onchange = event => {
    if (event.target.matches("[data-allergy]")) {
      const allergies = new Set(Array.isArray(db.profile.allergies) ? db.profile.allergies : []);
      if (event.target.checked) allergies.add(event.target.dataset.allergy);
      else allergies.delete(event.target.dataset.allergy);
      db.profile.allergies = [...allergies];
    } else if (event.target.matches("[data-health-field]")) {
      db.profile[event.target.dataset.healthField] = event.target.value;
    } else return;
    persist();
  };
  root.oninput = event => {
    if (!event.target.matches('[data-health-field="otherAllergies"]')) return;
    db.profile.otherAllergies = event.target.value;
    localStorage.setItem(KEY, JSON.stringify(db));
  };
  root.onfocusout = event => {
    if (event.target.matches('[data-health-field="otherAllergies"]')) persist();
  };
}
function renderBloodTests() {
  const tests = (db.bloodTests || []).slice().sort((a, b) => String(b.datetime || "").localeCompare(String(a.datetime || "")));
  $("#blood-test-list").innerHTML = tests.length ? tests.map(test => {
    const inRange = labRangeStatus(test.value, test.min, test.max);
    const hasRange = inRange !== null;
    const min = test.min == null || String(test.min).trim() === "" ? null : Number(test.min);
    const max = test.max == null || String(test.max).trim() === "" ? null : Number(test.max);
    const rangeText = hasRange ? `Lab range ${safe(min)}–${safe(max)} ${safe(test.unit)}` : "Lab reference range unavailable";
    const status = !hasRange ? "Not assessed" : inRange ? "Within entered range" : "Outside entered range";
    const statusClass = !hasRange ? "muted" : inRange ? "normal-value" : "abnormal-value";
    return `<article class="entry"><div class="entry-body"><strong>${safe(test.name)} · ${safe(test.value)} ${safe(test.unit)}</strong><small>${safe(test.datetime?.replace("T", " ") || "")} · ${rangeText}</small></div><b class="${statusClass}">${status}</b></article>`;
  }).join("") : `<p class="muted">Add results with their laboratory range to see changes over time.</p>`;
}
function renderNutritionLabReview() {
  const review = nutritionLabReview(db.profile, db.diary || [], db.bloodTests || [], today);
  const topicMarkup = review.topics.length
    ? review.topics.map(topic => `<article class="lab-review-topic lab-review-topic--${safe(topic.key)}"><div class="lab-review-topic-heading"><span class="lab-review-topic-icon">${iconMarkup(topic.key === "iron" ? "drop" : "molecule")}</span><div><h4>${safe(topic.label)}</h4><small>Optional discussion topic · not a test order</small></div></div><p>${safe(topic.reason)}</p><a href="${safe(topic.source)}" target="_blank" rel="noopener noreferrer">NIH Office of Dietary Supplements · official information</a></article>`).join("")
    : `<p class="muted">${review.adult ? "No specific discussion topic was generated from the recorded dietary pattern and age. This does not rule out a need for testing." : review.age == null ? "Age is not recorded, so age-based discussion topics are not generated." : "Adult-oriented discussion topics are not applied to people under 18; discuss individual needs with a paediatric clinician."}</p>`;
  const coverageMarkup = review.nutrientCoverage.map(item =>
    `<li><span>${safe(item.label)}</span><strong>${item.total == null ? "—" : `${Number(item.total.toFixed(2))} ${safe(item.unit)}`}</strong><small>${item.knownCount}/${item.entryCount} food records with a value · recorded total for this period, not a blood measurement</small></li>`
  ).join("");
  const resultMarkup = review.outOfRangeResults.length
    ? review.outOfRangeResults.map(result => `<article class="lab-review-result"><span class="lab-review-result-icon">${iconMarkup("chart")}</span><div><strong>${safe(result.name)} · ${safe(result.value)} ${safe(result.unit)}</strong><small>${safe(result.datetime.replace("T", " "))} · outside the range entered from the lab: ${safe(result.minimum)}–${safe(result.maximum)} ${safe(result.unit)}</small></div></article>`).join("")
    : `<p class="muted">${db.bloodTests?.length ? "No saved result is outside its complete, entered laboratory range." : "No blood-test results are recorded yet."}</p>`;
  byId("nutrition-lab-review").innerHTML = `
    <section class="lab-review-section">
      <div class="lab-review-section-heading"><span class="lab-review-section-icon">${iconMarkup("leaf")}</span><div><h3>Topics to discuss with a clinician</h3><small>Based on recorded age and dietary pattern only</small></div></div>
      <div class="lab-review-topics">${topicMarkup}</div>
    </section>
    <section class="lab-review-section">
      <div class="lab-review-section-heading"><span class="lab-review-section-icon">${iconMarkup("plate")}</span><div><h3>Food-log completeness</h3><small>${safe(review.fromDate)} to ${safe(review.asOfDate)} · ${review.foodRecordCount} food records across ${review.loggedDays} logged days</small></div></div>
      <ul class="lab-review-coverage">${coverageMarkup}</ul>
      <p class="muted">These are nutrition-label values in the diary, not measurements of what is in your blood. Missing values mean “not recorded,” not zero.</p>
    </section>
    <section class="lab-review-section">
      <div class="lab-review-section-heading"><span class="lab-review-section-icon">${iconMarkup("chart")}</span><div><h3>Saved laboratory results</h3><small>Compared only with the range you entered from that lab</small></div></div>
      <div class="lab-review-results">${resultMarkup}</div>
    </section>`;
}
function macroMarkup(logs) {
  const macros = analyzeNutrients(logs).filter(nutrient => nutrient.group === "macro");
  if (!logs.length) return `<p class="muted">Log food to analyse macro intake. Unknown values are not counted as zero.</p>`;
  return macros.map(nutrient => {
    const amount = nutrient.total === null ? "Unknown" : `${Number(nutrient.total.toFixed(1))} ${nutrient.unit} recorded`;
    const coverage = nutrient.entryCount
      ? `${nutrient.knownCount}/${nutrient.entryCount} food records have a value`
      : "No food records";
    return `<div class="nutrient-total nutrient-${nutrient.key}"><div class="macro-head">${nutrientInfoButton(nutrient)}<b>${safe(nutrient.label)}</b><span>${safe(amount)}</span></div><small class="muted">${safe(coverage)}</small></div>`;
  }).join("");
}
function nutrientDetailsMarkup(entries) {
  const values = analyzeNutrients(entries).filter(nutrient => ["other", "mineral", "vitamin"].includes(nutrient.group));
  if (!entries.length) return `<p class="muted">No foods logged in this period.</p>`;
  return `<div class="nutrient-table">${values.map(nutrient => {
    const total = nutrient.total === null ? "Not reported" : `${Number(nutrient.total.toFixed(2))} ${nutrient.unit} recorded`;
    return `<div class="nutrient-row nutrient-${nutrient.group}"><strong>${nutrientInfoButton(nutrient)}${safe(nutrient.label)}</strong><span>${safe(total)}</span><small>${nutrient.knownCount}/${nutrient.entryCount} food records have values; missing is not zero.</small></div>`;
  }).join("")}</div>`;
}
function dietaryFocusMarkup() {
  const pattern = db.profile.dietaryPattern || "unknown";
  const focus = ["vitaminB12", "iron", "calcium", "iodine", "selenium", "vitaminD", "zinc"];
  const entries = db.diary.filter(item => item.date === selectedDay());
  const stats = analyzeNutrients(entries);
  const summary = focus.map(key => {
    const nutrient = stats.find(item => item.key === key);
    const amount = nutrient.total === null ? "Not reported" : `${Number(nutrient.total.toFixed(1))} ${nutrient.unit}`;
    return `<span class="nutrient-chip nutrient-${key}">${nutrientInfoButton(nutrient)}<span>${safe(nutrient.label)}</span><b>${safe(amount)}</b></span>`;
  }).join("");
  const message = pattern === "vegan"
    ? "For vegan eating, pay particular attention to reliable vitamin B12 sources and plan a varied diet. Claife tracks recorded values only; it cannot assess adequacy or recommend supplements."
    : pattern === "vegetarian"
      ? "This summary highlights nutrients commonly checked in vegetarian meal planning. It is not a deficiency screen or a supplement recommendation."
      : "Choose a dietary pattern in Profile to show relevant tracking notes.";
  $("#dietary-nutrient-focus").innerHTML = `<p>${safe(message)}</p><div class="nutrient-chip-list">${summary}</div>`;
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
  const energyRecord = analyzeNutrients(rows).find(item => item.key === "calories");
  const daysWithEntries = new Set(rows.map(item => item.date)).size;
  const daysWithEnergy = new Set(rows.filter(item => item.calories != null && Number.isFinite(Number(item.calories))).map(item => item.date)).size;
  const recordedTotal = energyRecord.total === null ? "—" : `${Math.round(energyRecord.total)} kcal`;
  const activeAverage = !daysWithEnergy || energyRecord.total === null ? "—" : `${Math.round(energyRecord.total / daysWithEnergy)} kcal`;
  $("#nutrition-period-caption").textContent = `${from} – ${to}`;
  $("#nutrition-period-summary").innerHTML = `
    <div class="stat-tile stat-energy"><span class="stat-icon">${iconMarkup("flame")}</span><small>Recorded energy total</small><strong>${recordedTotal}</strong></div>
    <div class="stat-tile stat-days"><span class="stat-icon">${iconMarkup("calendar")}</span><small>Logged days</small><strong>${daysWithEntries} / ${period}</strong></div>
    <div class="stat-tile stat-average"><span class="stat-icon">${iconMarkup("chart")}</span><small>Average on days with known energy</small><strong>${activeAverage}</strong></div>
    <p class="period-note muted">Energy reported for ${energyRecord.knownCount}/${energyRecord.entryCount} food records. Unknown values are excluded, not treated as zero.</p>`;
  $("#nutrition-period-macros").innerHTML = macroMarkup(rows);
  $("#nutrition-period-details").innerHTML = nutrientDetailsMarkup(rows);
}
function renderCycleTracker() {
  const enabled = Boolean(db.profile.cycleTrackingEnabled);
  $("#cycle-enabled").checked = enabled;
  const root = $("#cycle-tracker-fields");
  const homeCard = $("#cycle-home-card");
  if (homeCard) homeCard.hidden = !enabled;
  if (!enabled) {
    root.innerHTML = "";
    $("#cycle-history").innerHTML = "";
    return;
  }
  const statistics = cycleStatistics(db.cycleEntries, today);
  const prediction = menstruationPrediction(db.cycleEntries, today);
  const starts = db.cycleEntries.filter(item => item.periodStarted && item.date <= today).map(item => item.date).sort();
  const latestStart = starts.at(-1);
  const formatDate = value => value;
  const predictionSummary = prediction.status === "estimate"
    ? `Estimated next period window: ${formatDate(prediction.earliest)}–${formatDate(prediction.latest)} (typical date ${formatDate(prediction.expected)}).`
    : prediction.status === "window-passed"
      ? `No period start has been logged in the estimated window (${formatDate(prediction.earliest)}–${formatDate(prediction.latest)}). Dates are only a rough estimate.`
      : prediction.status === "stale"
        ? "No estimate shown: the most recent period record is over 90 days old."
        : "Record three period start dates before a personal date estimate is available.";
  const intervalSummary = statistics.medianCycleDays === null
    ? "Log period start dates to see your recorded interval."
    : statistics.cycleIntervalsRecorded > 1
      ? `Median interval ${statistics.medianCycleDays} days (${statistics.shortestRecentCycleDays}–${statistics.longestRecentCycleDays} days across recent records).`
      : `One recorded interval: ${statistics.medianCycleDays} days.`;
  $("#home-cycle-summary").textContent = latestStart
    ? `Last recorded start ${formatDate(latestStart)}. ${intervalSummary} ${predictionSummary}`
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
    <section class="cycle-statistics" aria-label="Period history summary" aria-live="polite">
      <div><small>Recorded starts</small><strong>${statistics.startsRecorded}</strong></div>
      <div><small>Median period interval</small><strong>${statistics.medianCycleDays === null ? "—" : `${statistics.medianCycleDays} days`}</strong></div>
      <div><small>Last complete period length</small><strong>${statistics.completedBleedingDays === null ? "—" : `${statistics.completedBleedingDays} days`}</strong></div>
      <div class="period-prediction" role="status"><strong>${prediction.status === "estimate" ? "Estimated next period" : "Period estimate"}</strong><p>${safe(predictionSummary)}</p><small>Estimates use only your recorded start dates. They can be inaccurate and are not a diagnosis or contraception advice.</small></div>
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
    toast("Period entry saved on this device.");
  });
  root.querySelector("#delete-cycle-entry")?.addEventListener("click", () => {
    if (!window.confirm(`Delete the period entry for ${selectedDay()}?`)) return;
    db.cycleEntries = db.cycleEntries.filter(item => item.date !== selectedDay());
    persist();
    toast("Period entry deleted.");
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
    return `<article class="entry"><div class="entry-body"><strong>${safe(food.name)}</strong><small>${food.calories == null ? "Energy not reported" : `${safe(food.calories)} kcal / 100 g`}</small></div><button type="button" class="text-button" data-add-recipe-food="${safe(food.id)}" aria-label="${added ? "Already added" : `Add ${safe(food.name)} to recipe`}" ${added ? "disabled" : ""}>${added ? "Added" : "Add"}</button></article>`;
  }).join("") || `<p class="muted">Create foods first to build a recipe.</p>`;
  $("#recipe-ingredients").innerHTML = recipeDraft.map((item, index) => {
    const food = db.foods.find(entry => entry.id === item.foodId);
    const name = food?.name || item.foodName || item.foodSnapshot?.name || "Food";
    return `<article class="entry"><div class="entry-body"><strong>${safe(name)}</strong><small>${food?.calories == null ? "Energy not reported" : `${safe(food.calories)} kcal / 100 g`}</small></div><label class="ingredient-grams">g<input type="number" min=".1" step="any" value="${safe(item.grams)}" data-recipe-grams="${index}" aria-label="Grams of ${safe(name)}"></label><button type="button" class="remove" data-remove-recipe-food="${index}" aria-label="Remove ${safe(name)} ingredient">×</button></article>`;
  }).join("");
  $("#save-recipe").disabled = !$("#recipe-form").elements.name.value.trim() || !recipeDraft.length || recipeDraft.some(item => !(Number(item.grams) > 0));
}
function renderShoppingList() {
  const items = Array.isArray(db.shopping) ? db.shopping : [];
  const purchased = items.filter(item => item.checked).length;
  const pending = items.length - purchased;
  $("#shopping-summary").textContent = items.length
    ? `${pending} to buy · ${purchased} purchased`
    : "Your list is empty";
  $("#clear-completed-shopping").disabled = purchased === 0;
  $("#readd-recurring").disabled = !items.some(item => item.recurring);
  $("#shopping-list").innerHTML = items.length
    ? [...items].sort((left, right) => Number(Boolean(left.checked)) - Number(Boolean(right.checked)))
      .map(item => `<article class="entry shopping-item${item.checked ? " purchased" : ""}"><input type="checkbox" data-shopping="${safe(item.id)}" ${item.checked ? "checked" : ""} aria-label="Mark ${safe(item.name)} as purchased"><div class="entry-body"><strong>${safe(item.name)}</strong>${item.recurring ? '<small class="shopping-recurring">Repeats</small>' : ""}</div><button type="button" class="remove" data-remove-shopping="${safe(item.id)}" aria-label="Remove ${safe(item.name)} from shopping list">×</button></article>`).join("")
    : `<p class="shopping-empty muted">Add items above. Check them off as you shop.</p>`;
}
function renderFoodLibrary() {
  const search = normalizedText(byId("food-library-search").value.trim());
  const nutrientKey = byId("food-library-nutrient").value;
  byId("food-library-min").disabled = !nutrientKey;
  byId("food-library-max").disabled = !nutrientKey;
  const minimum = byId("food-library-min").value.trim().replace(",", ".");
  const maximum = byId("food-library-max").value.trim().replace(",", ".");
  const minValue = minimum === "" ? null : Number(minimum);
  const maxValue = maximum === "" ? null : Number(maximum);
  const foods = db.foods.filter(food => {
    if (search && !normalizedText(`${food.name} ${food.brand || ""}`).includes(search)) return false;
    if (!nutrientKey) return true;
    const value = food[nutrientKey];
    if (value == null || value === "" || !Number.isFinite(Number(value))) return false;
    return (minValue === null || Number(value) >= minValue) && (maxValue === null || Number(value) <= maxValue);
  });
  byId("food-list").innerHTML = foods.length ? foods.map(food => {
    const nutrient = nutrientKey ? NUTRIENTS.find(item => item.key === nutrientKey) : null;
    const nutrientText = nutrient && food[nutrientKey] != null
      ? ` · ${Number(food[nutrientKey])} ${nutrient.unit} ${nutrient.label.toLocaleLowerCase()} / 100 g`
      : "";
    const serving = Number(food.servingSizeGrams) > 0
      ? ` · typical portion ${formatGrams(Number(food.servingSizeGrams))} g`
      : "";
    return `<article class="entry food-library-item">${foodIconMarkup(food)}<div class="entry-body"><strong>${safe(food.name)}</strong><small>${safe(foodCategory(food).label)}${food.brand ? ` · ${safe(food.brand)}` : ""} · ${food.calories == null ? "Energy not reported" : `${food.calories} kcal`} · ${nutrientCompleteness(food)} / 100 g${nutrientText}${serving}${food.nutritionSource ? ` · ${safe(food.nutritionSource)}` : ""}${food.barcode ? ` · GTIN ${safe(food.barcode)}` : ""}${food.allergensKnown ? "" : " · allergen data unknown"}</small></div><div class="food-actions">${openFoodFactsLink(food)}<button type="button" class="text-button" data-edit-food="${safe(food.id)}" aria-label="Edit ${safe(food.name)}">Edit</button><button type="button" class="remove" data-delete-food="${safe(food.id)}" aria-label="Delete ${safe(food.name)}">×</button><button type="button" class="text-button" data-log-food="${safe(food.id)}" aria-label="Add ${safe(food.name)} to diary">＋</button></div></article>`;
  }).join("") : `<p class="muted">No saved foods match these filters.</p>`;
}

function render() {
  const day = selectedDay();
  const logs = db.diary.filter(x => x.date === day);
  const calorieData = analyzeNutrients(logs).find(item => item.key === "calories");
  const intake = calorieData.total ?? 0;
  const allCaloriesKnown = calorieData.knownCount === calorieData.entryCount;
  const intakeLabel = logs.length && calorieData.knownCount === 0
    ? "Energy not reported"
    : allCaloriesKnown
      ? `${Math.round(intake)} kcal`
      : `${Math.round(intake)} kcal recorded · ${calorieData.entryCount - calorieData.knownCount} unknown`;
  const burned = db.walks.filter(x => x.date === day).reduce((n, x) => n + (Number.isFinite(Number(x.calories)) ? Number(x.calories) : 0), 0);
  const { bmr, tdee, goal, goalMode, goalWarning, projection, activity, minutes } = energy();
  const displayName = db.profile.name?.trim() || "friend";
  $("#today-label").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long", month: "short", day: "numeric"
  }).format(new Date(`${day}T12:00:00`));
  $("#calendar-date-picker").value = day;
  $("#home-nutrients-heading").textContent = `Nutrients · ${day}`;
  $("#selected-date-type").textContent = day > today ? "Planning ahead" : day < today ? "Past day" : "Today";
  $("#nutrition-date-label").textContent = `NUTRITION · ${day}`;
  $("#go-to-today").hidden = day === today;
  renderDayStrip();
  $("#home-greeting").innerHTML = `Welcome back, ${safe(displayName)}.<br><em>One day at a time.</em>`;
  $("#profile-greeting").innerHTML = `${safe(displayName)}'s health<br><em>and progress.</em>`;
  const goalLabel = { maintain: "Maintenance", lose: "Weight loss", manual: "Manual target" }[goalMode];
  $("#goal-label").textContent = goal == null ? `${goalLabel} · not estimated` : goalLabel;
  $("#goal").textContent = goal == null ? "—" : Math.round(goal).toLocaleString("en-US");
  $("#goal-explanation").textContent = goal == null
    ? goalWarning || "Complete your profile or set a manual target to see a daily goal."
    : goalMode === "manual"
      ? "Your manually set daily target."
      : `${goalLabel} estimate · changes when your profile, activity, or goal changes. Not a medical prescription.`;
  $("#goal-forecast").textContent = weightProjectionText(projection);
  $("#goal-forecast").hidden = !projection;
  $("#remaining").textContent = goal == null || !allCaloriesKnown ? "—" : `${Math.round(goal - intake).toLocaleString("en-US")} kcal`;
  $("#eaten").textContent = intakeLabel;
  $("#burned").textContent = `${Math.round(burned)} kcal`;
  const progress = goal == null || !allCaloriesKnown ? 0 : Math.max(0, Math.min(100, intake / Math.max(1, goal) * 100));
  $("#calorie-progress").style.width = `${progress}%`;
  $("#calorie-progress").parentElement.setAttribute("aria-valuenow", String(Math.round(progress)));
  $("#calorie-progress").parentElement.setAttribute("aria-valuetext", goal == null || !allCaloriesKnown ? "Progress unavailable because the daily target or some energy values are unknown" : `${Math.round(progress)} percent`);
  $("#diary-list").innerHTML = renderDiary(logs);
  $("#diary-list").querySelectorAll("[data-meal-group]").forEach(group => {
    group.addEventListener("toggle", () => {
      if (group.open) expandedMeals.add(group.dataset.mealGroup);
      else expandedMeals.delete(group.dataset.mealGroup);
    });
  });
  const todayWalks = db.walks.filter(x => x.date === day);
  $("#activity-day-label").textContent = `Activity logged ${day === today ? "today" : day > today ? "on this future day" : "on this day"}`;
  $("#walk-summary").textContent = todayWalks.length ? `${todayWalks.reduce((n, x) => n + x.distance, 0).toFixed(1)} km · ${Math.round(burned)} kcal` : "No walk logged";
  $("#activity-estimate").textContent = `${activity} · average ${Math.round(minutes)} walking minutes per day over the last 7 days.`;
  renderFoodLibrary();
  renderFoodPicker();
  $("#macro-summary").innerHTML = macroMarkup(logs);
  $("#home-macro-summary").innerHTML = macroMarkup(logs);
  $("#home-nutrient-details").innerHTML = nutrientDetailsMarkup(logs);
  dietaryFocusMarkup();
  renderNutritionStats();
  renderCycleTracker();
  const clinical = clinicalEstimate(db.profile);
  const profileAge = profileWithCurrentAge(db.profile).age;
  const bmi = bodyMassIndex(db.profile.weight, db.profile.height, profileAge);
  const profileStats = [
    { icon: "scale", label: "Current weight", value: `${db.profile.weight} kg`, color: "profile-weight" },
    { icon: "target", label: "Target weight", value: `${db.profile.target} kg`, color: "profile-target" },
    { icon: "scale", label: "BMI", value: bmi.value == null ? "Not available" : String(bmi.value), detail: bmi.category || "Adult reference not applied", color: "profile-bmi" },
    { icon: "flame", label: "Resting energy", value: bmr == null ? "Not estimated" : `${bmr} kcal/day`, detail: clinical.formula || clinical.referenceProfile, color: "profile-bmr" },
    { icon: "wave", label: "Maintenance estimate", value: tdee == null ? "Not estimated" : `${tdee} kcal/day`, detail: "Includes recent logged walks", color: "profile-tdee" },
    { icon: "bowl", label: "Daily goal", value: goal == null ? "Not estimated" : `${goal} kcal/day`, detail: goalLabel, color: "profile-goal" }
  ];
  $("#profile-summary").innerHTML = `
    <div class="profile-person"><span class="profile-person-icon">${iconMarkup("person")}</span><div><h3>${safe(displayName)}</h3><p>${profileAge == null ? "Age not recorded" : `${profileAge} years`} · ${db.profile.height} cm</p></div></div>
    <div class="profile-stat-grid">${profileStats.map(stat => stat.color === "profile-bmi"
      ? `<button type="button" class="profile-stat ${stat.color} bmi-stat-button" data-bmi-info aria-haspopup="dialog" aria-label="BMI ${safe(stat.value)}. Press for detailed information."><span class="profile-stat-icon">${iconMarkup(stat.icon)}</span><small>${safe(stat.label)}</small><strong>${safe(stat.value)}</strong><span class="profile-stat-detail">${safe(stat.detail)} · Tap for details</span></button>`
      : `<div class="profile-stat ${stat.color}"><span class="profile-stat-icon">${iconMarkup(stat.icon)}</span><small>${safe(stat.label)}</small><strong>${safe(stat.value)}</strong>${stat.detail ? `<span class="profile-stat-detail">${safe(stat.detail)}</span>` : ""}</div>`).join("")}</div>
    <p class="profile-bmi-note muted">${safe(bmiSummaryText(db.profile.weight, db.profile.height, db.profile.dateOfBirth, db.profile.age))}</p>
    ${projection ? `<div class="profile-forecast"><span class="profile-stat-icon">${iconMarkup("calendar")}</span><div><strong>Weight-loss forecast</strong><p>${safe(weightProjectionText(projection))}</p><small>Linear planning estimate using an approximate 7,700 kcal per kg deficit; actual progress varies.</small></div></div>` : ""}
    <p class="profile-activity-note muted">${safe(activity)} · ${clinical.referenceProfile}. Energy figures are population estimates, not clinical measurements.</p>`;
  $("#profile-summary").querySelector("[data-bmi-info]")?.addEventListener("click", () => {
    byId("bmi-info-value").textContent = bmi.value == null
      ? "BMI cannot be calculated until valid height and weight are entered."
      : `Current BMI: ${bmi.value}${bmi.category ? ` · ${bmi.category}` : ""}.`;
    openDialog("bmi-info-dialog");
  });
  $("#profile-meds").innerHTML = db.meds.length ? db.meds.map(m => {
    const taken = db.intakes.some(i => i.date === day && i.id === m.id);
    return `<article class="entry"><input type="checkbox" data-med="${safe(m.id)}" ${taken ? "checked" : ""} aria-label="Mark ${safe(m.name)} as taken"><div class="entry-body"><strong style="color:var(--pink)">${safe(m.name)}</strong><small>${safe(m.dosage)} · ${safe(m.frequency)}</small></div></article>`;
  }).join("") : `<p class="muted">No medication reminders yet.</p>`;
  $("#medication-list").innerHTML = db.meds.length ? db.meds.map(m => {
    const taken = db.intakes.some(i => i.date === day && i.id === m.id);
    return `<article class="entry"><input type="checkbox" data-med="${safe(m.id)}" ${taken ? "checked" : ""} aria-label="Mark ${safe(m.name)} as taken"><div class="entry-body"><strong style="color:var(--pink)">${safe(m.name)}</strong><small>${safe(m.dosage)} · ${safe(m.frequency)}</small></div></article>`;
  }).join("") : `<article class="compact muted">Add reminders from your Profile.</article>`;
  $("#recipe-list").innerHTML = db.recipes.length ? db.recipes.map(r => {
    const per100 = r.calories == null ? null : r.totalWeightGrams > 0 ? Math.round(r.calories * 100 / r.totalWeightGrams) : Math.round(r.calories);
    const ingredientText = (r.ingredients || []).map(i => `${safe(db.foods.find(f => f.id === i.foodId)?.name || i.foodName || i.foodSnapshot?.name || "Food")} ${i.grams} g`).join(", ");
    return `<article class="entry"><div class="entry-body"><strong>${safe(r.name)}</strong><small>${per100 == null ? "Energy not reported" : `${per100} kcal / 100 g`}${ingredientText ? ` · ${ingredientText}` : ""}</small></div><button class="text-button" data-recipe="${safe(r.id)}" aria-label="Add ${safe(r.name)} to diary">＋</button></article>`;
  }).join("") : `<p class="muted">Save recipes from your food library.</p>`;
  renderShoppingList();
  $("#notes").value = db.note || "";
  const weights = db.weights.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
  const min = Math.min(...weights.map(x => x.weight), db.profile.target) - 2;
  const max = Math.max(...weights.map(x => x.weight), db.profile.target) + 2;
  $("#weight-chart").innerHTML = weights.length ? weights.map(x => `<span style="height:${Math.max(8, (x.weight - min) / Math.max(1, max - min) * 100)}%" title="${x.weight} kg"><small>${safe(x.date.slice(5))}</small></span>`).join("") : `<p class="muted">Log your weight to see progress here.</p>`;
  $("#weight-chart").setAttribute("aria-label", weights.length
    ? `Weight history: ${weights.map(item => `${item.date}, ${item.weight} kilograms`).join("; ")}`
    : "Weight history is empty. Log a weight to start.");
  renderClinicalProfile();
  renderHealthProfile();
  renderBloodTests();
  renderNutritionLabReview();
}
function renderOnboarding() {
  const fields = $("#onboarding-fields");
  $("#onboarding-step-label").textContent = `Step ${onboardingStep + 1} of 3`;
  $("#onboarding-back").hidden = onboardingStep === 0;
  $("#onboarding-next").textContent = onboardingStep === 2 ? "Finish setup" : "Continue";
  if (onboardingStep === 0) {
    fields.innerHTML = `<p class="muted">A few basics help personalise your daily estimates.</p>
      <label>Your name (optional)<input data-onboard="name" value="${safe(onboardingDraft.name)}"></label>
      <label>Date of birth<input data-onboard="dateOfBirth" type="date" max="${today}" value="${safe(onboardingDraft.dateOfBirth || "")}" required></label>
      <p class="muted">Age is calculated from this date on your device. Energy equations are only used for adults.</p>
      <label>Optional equation coefficient<select data-onboard="sex"><option value="">Not selected</option><option value="female">Female Mifflin coefficient</option><option value="male">Male Mifflin coefficient</option><option value="other">Other / no estimate</option></select></label>
      <label>Height (cm)<input data-onboard="height" type="number" min="100" step="any" value="${safe(onboardingDraft.height)}" required></label>
      <label>Current weight (kg)<input data-onboard="weight" type="number" min="25" step="any" value="${safe(onboardingDraft.weight)}" required></label>`;
    fields.querySelector('[data-onboard="sex"]').value = onboardingDraft.sex || "";
  } else if (onboardingStep === 1) {
    fields.innerHTML = `<p class="muted">Set a goal now, or change it later in Profile.</p>
      <label data-onboard-target>Target weight (kg)<input data-onboard="target" type="number" min="25" step="any" value="${safe(onboardingDraft.target)}"></label>
      <label>Calorie goal<select data-onboard="plan"><option value="maintain">Maintain current weight</option><option value="lose">Lose weight gradually</option><option value="manual">Set calorie target manually</option></select></label>
      <label data-onboard-limit>Daily calorie target<input data-onboard="limit" type="number" min="1" value="${safe(onboardingDraft.limit)}"></label>
      <p class="muted" data-goal-help aria-live="polite"></p>`;
    const plan = fields.querySelector('[data-onboard="plan"]');
    plan.value = normalizedGoalMode(onboardingDraft);
    plan.addEventListener("change", () => syncGoalControls(fields, plan.value));
    fields.addEventListener("input", event => {
      if (["target", "limit"].includes(event.target.dataset.onboard)) syncGoalControls(fields, plan.value);
    });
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
        onboardingDraft.chromosomes = explicitChromosomes(onboardingDraft);
        selector = `[data-bio="${target.dataset.bio}"]`;
      }
      else if (target.matches("[data-clinical-field]")) {
        const key = target.dataset.clinicalField;
        onboardingDraft[key] = target.type === "checkbox" ? target.checked :
          target.type === "number" ? (target.value === "" ? null : Number(target.value)) : target.value;
        onboardingDraft.chromosomes = explicitChromosomes(onboardingDraft);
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
    const profileInputs = container === $("#profile-form")
      ? {
          ...db.profile,
          dateOfBirth: container.elements.dateOfBirth.value,
          age: ageFromDateOfBirth(container.elements.dateOfBirth.value, today),
          sex: container.elements.sex.value,
          height: Number(container.elements.height.value),
          weight: Number(container.elements.weight.value),
          target: Number(container.elements.target.value),
          limit: Number(container.elements.limit.value),
          plan: mode
        }
      : {
          ...onboardingDraft,
          age: ageFromDateOfBirth(container.querySelector('[data-onboard="dateOfBirth"]')?.value || onboardingDraft.dateOfBirth, today),
          sex: container.querySelector('[data-onboard="sex"]')?.value || onboardingDraft.sex,
          height: Number(container.querySelector('[data-onboard="height"]')?.value ?? onboardingDraft.height),
          weight: Number(weightInput?.value ?? onboardingDraft.weight),
          target: Number(targetInput?.value ?? onboardingDraft.target),
          limit: Number(limitInput?.value ?? onboardingDraft.limit),
          plan: mode
        };
    if (mode === "manual") {
      const manualTarget = Number(profileInputs.limit);
      help.textContent = Number.isFinite(manualTarget) && manualTarget > 0
        ? `Manual target: ${Math.round(manualTarget)} kcal/day. This is not a recommendation.`
        : "Enter a positive calorie target. This is not a recommendation.";
      return;
    }
    if (mode === "lose" && !(profileInputs.target > 0 && profileInputs.target < profileInputs.weight)) {
      help.textContent = "Enter a target weight below your current weight to preview a gradual-loss goal.";
      return;
    }
    const preview = energy(today, profileInputs);
    if (preview.goal == null) {
      help.textContent = "This goal cannot be estimated with the current profile. Add a valid date of birth and, if appropriate, an equation coefficient or body-fat percentage; otherwise choose a manual target.";
    } else {
      help.textContent = `${mode === "maintain" ? "Maintenance" : "Weight-loss"} estimate: ${preview.goal} kcal/day.${preview.projection ? ` ${weightProjectionText(preview.projection)}` : ""} Changing this goal updates the daily target; this is a planning estimate, not a medical prescription.`;
    }
  }
}
function normalizeImportedBackup(backup) {
  if (!backup || typeof backup !== "object" || Array.isArray(backup)) {
    throw new TypeError("Backup must be a JSON object.");
  }
  const imported = fresh();
  const arrayFor = (...keys) => {
    const key = keys.find(candidate => Object.hasOwn(backup, candidate));
    if (!key) return [];
    if (!Array.isArray(backup[key])) throw new TypeError(`Backup field "${key}" must be an array.`);
    return backup[key];
  };
  const optionalNumber = value => value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);
  const sourceProfile = backup.profile && typeof backup.profile === "object" ? backup.profile : {};
  const clinical = backup.clinicalProfile && typeof backup.clinicalProfile === "object" ? backup.clinicalProfile : {};
  const biologicalSelection = clinical.biologicalSelection ?? sourceProfile.biologicalSelection ?? "";
  const intersexProfileType = clinical.intersexProfileType ?? sourceProfile.intersexProfileType ?? "condition";
  const dateOfBirth = isValidDateKey(sourceProfile.dateOfBirth) && sourceProfile.dateOfBirth <= today
    ? sourceProfile.dateOfBirth
    : "";
  imported.profile = {
    ...defaultProfile(),
    ...sourceProfile,
    name: sourceProfile.name ?? sourceProfile.displayName ?? "",
    dateOfBirth,
    age: dateOfBirth
      ? ageFromDateOfBirth(dateOfBirth, today)
      : sourceProfile.age ?? defaultProfile().age,
    height: sourceProfile.height ?? sourceProfile.heightCm ?? defaultProfile().height,
    weight: sourceProfile.weight ?? sourceProfile.weightKg ?? defaultProfile().weight,
    target: sourceProfile.target ?? sourceProfile.targetWeightKg ?? defaultProfile().target,
    limit: sourceProfile.limit ?? sourceProfile.calorieLimit ?? defaultProfile().limit,
    plan: normalizedGoalMode({
      ...defaultProfile(), ...sourceProfile,
      weight: sourceProfile.weight ?? sourceProfile.weightKg ?? defaultProfile().weight,
      target: sourceProfile.target ?? sourceProfile.targetWeightKg ?? defaultProfile().target,
      plan: sourceProfile.plan ?? (sourceProfile.sustainablePlan === false ? "manual" : defaultProfile().plan)
    }),
    dietaryPattern: sourceProfile.dietaryPattern || "unknown",
    bloodGroup: sourceProfile.bloodGroup || "",
    allergies: Array.isArray(sourceProfile.allergies) ? sourceProfile.allergies : [],
    otherAllergies: sourceProfile.otherAllergies || "",
    biologicalSelection,
    isTrans: clinical.isTrans ?? sourceProfile.isTrans ?? false,
    isOnHormones: clinical.isOnHormones ?? sourceProfile.isOnHormones ?? false,
    hormoneType: clinical.hormoneType ?? sourceProfile.hormoneType ?? "",
    hormoneRegimen: clinical.hormoneRegimen ?? clinical.hormoneRegimenList ?? sourceProfile.hormoneRegimen ?? "",
    hormoneDosage: clinical.hormoneDosage ?? sourceProfile.hormoneDosage ?? "",
    hormoneStartDate: clinical.hormoneStartDate ?? sourceProfile.hormoneStartDate ?? "",
    monthsAtTargetHormone: clinical.monthsOnHormones ?? clinical.monthsAtTargetHormone ?? sourceProfile.monthsAtTargetHormone ?? 0,
    hormoneLevelsAtTarget: clinical.hormoneLevelsAtTarget ?? sourceProfile.hormoneLevelsAtTarget ?? false,
    intersexProfileType,
    intersexCondition: clinical.intersexCondition ?? sourceProfile.intersexCondition ?? "",
    customIntersexCondition: clinical.customIntersexCondition ?? sourceProfile.customIntersexCondition ?? "",
    chromosomes: explicitChromosomes({
      biologicalSelection,
      intersexProfileType,
      chromosomes: clinical.chromosomes ?? sourceProfile.chromosomes ?? ""
    }),
    estradiolPgMl: clinical.estradiolPgMl ?? sourceProfile.estradiolPgMl ?? null,
    testosteroneNgDl: clinical.testosteroneNgDl ?? sourceProfile.testosteroneNgDl ?? null,
    bodyFatPercent: clinical.bodyFatPercent ?? sourceProfile.bodyFatPercent ?? null,
    menstrualCycleActive: clinical.menstrualCycleActive ?? sourceProfile.menstrualCycleActive ?? false,
    cycleTrackingEnabled: clinical.cycleTrackingEnabled ?? sourceProfile.cycleTrackingEnabled ?? false,
    onboardingComplete: true
  };
  imported.idealFoodGroups = arrayFor("idealFoodGroups").map(raw => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new TypeError("Backup contains an invalid ideal food profile.");
    }
    const category = FOOD_CATEGORIES.find(item => item.id === raw.category);
    const subcategory = category?.subcategories.find(item => item.id === raw.subcategory);
    const label = String(raw.label || "").trim();
    const nutrientValues = raw.nutrients && typeof raw.nutrients === "object" ? raw.nutrients : {};
    const nutrients = Object.fromEntries(NUTRIENTS.map(item => [
      item.key, optionalNumber(nutrientValues[item.key])
    ]));
    if (!label || !category || !subcategory ||
        !Object.values(nutrients).some(value => value != null)) {
      throw new TypeError("Backup contains an incomplete ideal food profile.");
    }
    const originalSource = raw.originalSource && typeof raw.originalSource === "object"
      ? {
        source: String(raw.originalSource.source || ""),
        sourceDataset: String(raw.originalSource.sourceDataset || ""),
        sourceName: String(raw.originalSource.sourceName || ""),
        sourceFdcId: optionalNumber(raw.originalSource.sourceFdcId)
      }
      : undefined;
    return {
      id: String(raw.id || `custom-${crypto.randomUUID()}`),
      label,
      category: category.id,
      subcategory: subcategory.id,
      icon: Object.hasOwn(APP_ICON_SHAPES, raw.icon) ? raw.icon : category.icon,
      source: typeof raw.source === "string" ? raw.source : null,
      sourceName: typeof raw.sourceName === "string" ? raw.sourceName : null,
      sourceFdcId: optionalNumber(raw.sourceFdcId),
      sourceDataset: String(raw.sourceDataset || "User-defined ideal profile"),
      originalSource,
      nutrients
    };
  });
  const foods = arrayFor("foods");
  const foodIdMap = new Map();
  imported.foods = foods.map(raw => {
    const id = String(raw.id || crypto.randomUUID());
    const category = foodCategory(raw).id;
    const food = {
      ...raw, id, name: String(raw.name || "Imported food"), barcode: raw.barcode || "",
      category, icon: FOOD_ICONS.includes(raw.icon) ? raw.icon : "",
      calories: optionalNumber(raw.calories ?? raw.caloriesPer100g),
      density: optionalNumber(raw.density ?? raw.densityGramsPerMl) ?? 1,
      allergens: Array.isArray(raw.allergens) ? raw.allergens : String(raw.allergens || "").split(",").map(value => value.trim()).filter(Boolean),
      allergensKnown: Boolean(raw.allergensKnown),
      dietaryClass: raw.dietaryClass || "unknown"
    };
    for (const nutrient of NUTRIENTS.filter(item => item.group !== "energy")) {
      const aliases = {
        protein: "proteinPer100g", carbs: "carbsPer100g", fat: "fatPer100g",
        fiber: "fiberPer100g", saturatedFat: "saturatedFatPer100g"
      };
      food[nutrient.key] = optionalNumber(raw[nutrient.key] ?? raw[aliases[nutrient.key]]);
    }
    foodIdMap.set(String(raw.id || id), id);
    foodIdMap.set(food.name.toLocaleLowerCase(), id);
    return food;
  });
  const importedDiary = arrayFor("diary", "foodDiary");
  imported.diary = importedDiary.map(item => {
    const name = item.name || item.food || item.foodName || "Food";
    const record = {
      ...item, id: String(item.id || crypto.randomUUID()), date: item.date || today, meal: item.meal || "Snack",
      name, foodId: foodIdMap.get(String(item.foodId)) || foodIdMap.get(String(name).toLocaleLowerCase()) || item.foodId || null,
      grams: optionalNumber(item.grams ?? item.quantityGrams),
      calories: optionalNumber(item.calories ?? item.caloriesKcal),
      mealStartTime: item.mealStartTime || "", mealEndTime: item.mealEndTime || ""
    };
    for (const nutrient of NUTRIENTS.filter(value => value.group !== "energy")) {
      const aliases = { protein: "proteinGrams", carbs: "carbsGrams", fat: "fatGrams", fiber: "fiberGrams" };
      record[nutrient.key] = optionalNumber(item[nutrient.key] ?? item[aliases[nutrient.key]]);
    }
    return record;
  });
  imported.walks = arrayFor("walks", "walking").map(item => ({
    ...item, id: String(item.id || crypto.randomUUID()), date: item.date || today,
    distance: optionalNumber(item.distance ?? item.distanceKm),
    duration: optionalNumber(item.duration ?? item.durationMinutes),
    slope: optionalNumber(item.slope ?? item.slopePercent),
    elevation: optionalNumber(item.elevation ?? item.elevationGainMeters),
    steps: optionalNumber(item.steps), calories: optionalNumber(item.calories ?? item.caloriesBurned)
  }));
  imported.weights = arrayFor("weights", "weight").map(item => ({
    ...item, id: String(item.id || crypto.randomUUID()), date: item.date || today,
    weight: optionalNumber(item.weight ?? item.weightKg), note: item.note || ""
  }));
  imported.meds = arrayFor("meds", "medications", "medicationPlans").map(item => ({
    ...item, id: String(item.id || crypto.randomUUID()), name: item.name || "Medication",
    dosage: item.dosage || "", frequency: item.frequency || "Daily", scheduledTimes: item.scheduledTimes || ""
  }));
  imported.intakes = arrayFor("intakes", "medicationIntakes").map(item => ({
    ...item, id: String(item.id || imported.meds.find(med => med.name === (item.medication || item.medicationName))?.id || ""),
    date: item.date || today, taken: item.taken !== false
  }));
  imported.bloodTests = arrayFor("bloodTests").map(item => ({
    ...item, id: String(item.id || crypto.randomUUID()), name: item.name || item.test || item.testName || "Blood test",
    value: optionalNumber(item.value), unit: item.unit || "", min: optionalNumber(item.min ?? item.referenceMin),
    max: optionalNumber(item.max ?? item.referenceMax),
    datetime: item.datetime || (item.timeEpochMillis ? toLocalDateTime(Number(item.timeEpochMillis)) :
      item.date ? `${item.date}T${String(item.time || "00:00").slice(0, 5)}` : `${today}T00:00`)
  }));
  imported.cycleEntries = arrayFor("cycleEntries").map(item => ({
    ...item, id: String(item.id || crypto.randomUUID()), date: item.date || today,
    flowLevel: item.flowLevel || "not_recorded", periodStarted: Boolean(item.periodStarted),
    periodEnded: Boolean(item.periodEnded), painLevel: optionalNumber(item.painLevel),
    symptoms: Array.isArray(item.symptoms) ? item.symptoms.join("|") : String(item.symptoms || ""),
    mood: item.mood || "", discharge: item.discharge || "", note: item.note || ""
  }));
  imported.recipes = arrayFor("recipes").map(item => ({
    ...item, id: String(item.id || crypto.randomUUID()), name: item.name || "Imported recipe",
    calories: optionalNumber(item.calories ?? item.caloriesPerServing),
    protein: optionalNumber(item.protein ?? item.proteinPerServing),
    carbs: optionalNumber(item.carbs ?? item.carbsPerServing),
    fat: optionalNumber(item.fat ?? item.fatPerServing),
    fiber: optionalNumber(item.fiber ?? item.fiberPerServing),
    totalWeightGrams: optionalNumber(item.totalWeightGrams) ?? 0,
    ingredients: (Array.isArray(item.ingredients) ? item.ingredients : []).map(ingredient => ({
      ...ingredient,
      foodId: foodIdMap.get(String(ingredient.foodId)) || foodIdMap.get(String(ingredient.foodName || "").toLocaleLowerCase()) || ingredient.foodId,
      grams: optionalNumber(ingredient.grams ?? ingredient.quantityGrams)
    })).filter(ingredient => ingredient.foodId && ingredient.grams > 0)
  }));
  imported.shopping = arrayFor("shopping").map(item => ({
    ...item, id: String(item.id || crypto.randomUUID()), name: item.name,
    recurring: Boolean(item.recurring ?? item.isRecurring), checked: Boolean(item.checked ?? item.isChecked)
  })).filter(item => item.name);
  imported.note = String(backup.note || "");
  imported.selectedDate = isValidDateKey(backup.selectedDate) ? backup.selectedDate
    : isValidDateKey(backup.period?.to) ? backup.period.to : today;
  return imported;
}
function commitImportedBackup(backup) {
  const imported = normalizeImportedBackup(backup);
  localStorage.setItem(KEY, JSON.stringify(imported));
  db = imported;
  ensureDefaultFoods();
  localStorage.setItem(KEY, JSON.stringify(db));
  window.claifeHasLocalData = true;
  render();
}
window.claifeImportLegacyBackup = raw => {
  if (window.claifeHasLocalData) return true;
  try {
    commitImportedBackup(JSON.parse(raw));
    if (byId("onboarding-dialog").open) byId("onboarding-dialog").close();
    toast("Your existing Claife data has been moved to this app.");
    return true;
  } catch (error) {
    console.error("Could not migrate the existing Claife data.", error);
    toast("Could not complete migration. Reload to check saved data; the original database remains available.");
    return false;
  }
};
function sizeAndroidDialog(dialog) {
  if (!isAndroidWebView) return;
  const width = `${Math.max(1, Math.round(window.innerWidth))}px`;
  const height = `${Math.max(1, Math.round(window.innerHeight))}px`;
  const bounds = {
    position: "fixed", top: "0px", right: "0px", bottom: "0px", left: "0px",
    width, minWidth: width, height, minHeight: height, maxWidth: "none", maxHeight: "none",
    margin: "0px", transform: "none", boxSizing: "border-box", borderRadius: "0px",
    zIndex: "9999"
  };
  for (const [property, value] of Object.entries(bounds)) {
    dialog.style.setProperty(property.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`), value, "important");
  }
}
function showDialog(dialog) {
  sizeAndroidDialog(dialog);
  dialog.showModal();
}
if (isAndroidWebView) {
  const resizeOpenDialogs = () => document.querySelectorAll("dialog[open]").forEach(sizeAndroidDialog);
  window.addEventListener("resize", resizeOpenDialogs);
  window.visualViewport?.addEventListener("resize", resizeOpenDialogs);
}
function openDialog(id) {
  if (id === "food-picker-dialog") renderFoodPicker();
  if (id === "walk-dialog") {
    openWalkEditor();
    return;
  }
  if (id === "recipe-dialog") {
    recipeDraft = [];
    $("#recipe-form").reset();
    renderRecipeBuilder();
  }
  showDialog(byId(id));
}
document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", event => {
  event.preventDefault();
  activateTab(button.dataset.tab);
}));
const androidHtmlTools = $("#android-html-tools");
if (window.AndroidBridge?.chooseCustomHtmlFile && androidHtmlTools) {
  const customHtmlActive = Boolean(window.AndroidBridge.isCustomHtmlActive?.());
  androidHtmlTools.hidden = false;
  $("#custom-html-status").textContent = customHtmlActive
    ? "A replaceable HTML file is active."
    : "The built-in app is active.";
  $("#restore-bundled-html").hidden = !customHtmlActive;
  $("#import-custom-html").addEventListener("click", () => window.AndroidBridge.chooseCustomHtmlFile());
  $("#restore-bundled-html").addEventListener("click", () => window.AndroidBridge.restoreBundledApp());
}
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
  activateTab("cycle");
  $("#cycle-card").scrollIntoView({ behavior: "smooth", block: "start" });
  $("#cycle-enabled").focus({ preventScroll: true });
});
$("#open-cycle-tab").addEventListener("click", () => activateTab("cycle"));
document.querySelectorAll("[data-open]").forEach(button => button.addEventListener("click", () => {
  if (button.dataset.open === "profile-dialog") {
    const f = $("#profile-form");
    for (const [k, v] of Object.entries({ name: db.profile.name || "", dateOfBirth: db.profile.dateOfBirth || "", sex: db.profile.sex, height: db.profile.height, weight: db.profile.weight, target: db.profile.target, plan: normalizedGoalMode(db.profile), limit: db.profile.limit })) f.elements[k].value = v ?? "";
    f.elements.dateOfBirth.max = today;
    syncGoalControls(f, f.elements.plan.value);
    updateProfileBmiPreview(f);
  }
  if (button.dataset.open === "blood-test-dialog") {
    const now = new Date();
    const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    $("#blood-test-form").elements.datetime.value = localNow;
  }
  openDialog(button.dataset.open);
}));
$("#profile-form").elements.plan.addEventListener("change", event => syncGoalControls($("#profile-form"), event.target.value));
$("#profile-form").addEventListener("input", event => {
  if (["dateOfBirth", "sex", "height", "weight", "target", "limit"].includes(event.target.name)) {
    syncGoalControls($("#profile-form"), $("#profile-form").elements.plan.value);
  }
  if (["dateOfBirth", "height", "weight"].includes(event.target.name)) updateProfileBmiPreview();
});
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
$("#diary-list").addEventListener("change", event => {
  const input = event.target.closest("[data-meal-time]");
  if (!input) return;
  const meal = input.dataset.mealTime;
  db.diary.forEach(entry => {
    if (entry.date === selectedDay() && entry.meal === meal) entry.mealStartTime = input.value;
  });
  persist();
  toast(`${meal} time updated.`);
});
document.querySelectorAll("[data-stats-period]").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll("[data-stats-period]").forEach(item => {
    const selected = item === button;
    item.classList.toggle("selected", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  renderNutritionStats();
}));
$("#food-picker-search").addEventListener("input", renderFoodPicker);
$("#quick-add-food").addEventListener("click", () => openDialog("food-picker-dialog"));
$("#food-library-search").addEventListener("input", renderFoodLibrary);
$("#food-library-nutrient").addEventListener("change", renderFoodLibrary);
$("#food-library-min").addEventListener("input", renderFoodLibrary);
$("#food-library-max").addEventListener("input", renderFoodLibrary);
$("#start-meal").addEventListener("click", startMealBuilder);
$("#manage-ideal-foods").addEventListener("click", () => {
  activeIdealFoodCategory = "all";
  openIdealFoodManager();
});
$("#create-ideal-food").addEventListener("click", () => openIdealFoodEditor());
$("#ideal-food-manager-search").addEventListener("input", renderIdealFoodManager);
$("#ideal-food-manager-categories").addEventListener("click", event => {
  const filter = event.target.closest("[data-ideal-category-filter]");
  if (!filter) return;
  activeIdealFoodCategory = filter.dataset.idealCategoryFilter;
  renderIdealFoodManager();
});
$("#ideal-food-form").elements.category.addEventListener("change", () => updateIdealFoodSubcategoryOptions());
$("#ideal-food-form").addEventListener("submit", saveIdealFoodGroup);
byId("ideal-food-editor-dialog").addEventListener("close", () => {
  if (!returnToIdealFoodManager) return;
  returnToIdealFoodManager = false;
  openIdealFoodManager();
});
$("#food-browser-categories").addEventListener("click", event => {
  const filter = event.target.closest("[data-food-category-filter]");
  if (!filter) return;
  activeFoodCategory = filter.dataset.foodCategoryFilter;
  activeFoodSubcategory = "all";
  renderFoodPicker();
});
$("#food-browser-subcategories").addEventListener("click", event => {
  const filter = event.target.closest("[data-food-subcategory-filter]");
  if (!filter) return;
  activeFoodSubcategory = filter.dataset.foodSubcategoryFilter;
  renderFoodPicker();
});
$("#meal-food-search").addEventListener("input", renderMealBuilderFoods);
$("#meal-food-picker").addEventListener("click", event => {
  const button = event.target.closest("[data-meal-add-kind]");
  if (!button) return;
  const kind = button.dataset.mealAddKind;
  const id = String(button.dataset.mealAddId);
  if (mealDraft.some(item => item.kind === kind && item.id === id)) {
    toast("This item is already in the meal. Adjust its amount below.");
    return;
  }
  const source = kind === "food"
    ? db.foods.find(food => String(food.id) === id)
    : db.recipes.find(recipe => String(recipe.id) === id);
  const serving = kind === "food" ? Number(source?.servingSizeGrams) : Number(source?.totalWeightGrams);
  mealDraft.push({ kind, id, grams: Number.isFinite(serving) && serving > 0 ? serving : 100 });
  renderMealDraft();
});
$("#meal-draft").addEventListener("click", event => {
  const button = event.target.closest("[data-meal-remove]");
  if (!button) return;
  mealDraft.splice(Number(button.dataset.mealRemove), 1);
  renderMealDraft();
});
$("#meal-draft").addEventListener("input", event => {
  const input = event.target.closest("[data-meal-grams]");
  if (!input) return;
  const item = mealDraft[Number(input.dataset.mealGrams)];
  if (item) item.grams = input.value;
  updateMealSaveButton();
});
$("#meal-builder-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!mealDraft.length || mealDraft.some(item =>
    !mealDraftSource(item) || !Number.isFinite(Number(item.grams)) || Number(item.grams) <= 0
  )) {
    toast("Add at least one food and enter a positive amount for each item.");
    return;
  }
  const form = event.currentTarget;
  const values = new FormData(form);
  const warningFoods = mealDraft.flatMap(draft => {
    const source = mealDraftSource(draft);
    if (!source) return [];
    if (draft.kind === "food") return [source];
    return (source.ingredients || []).map(item =>
      db.foods.find(food => String(food.id) === String(item.foodId)) || item.foodSnapshot
    ).filter(Boolean);
  });
  if (!confirmFoodUse(warningFoods)) return;
  const meal = String(values.get("meal"));
  const start = String(values.get("mealStartTime") || "");
  const end = String(values.get("mealEndTime") || "");
  const entries = mealDraft.map(draft => {
    const source = mealDraftSource(draft);
    const grams = Number(draft.grams);
    return draft.kind === "food"
      ? foodDiaryEntry(source, grams, meal, start, end)
      : recipeDiaryEntry(source, grams, meal, start, end);
  });
  db.diary.push(...entries);
  expandedMeals.add(meal);
  mealDraft = [];
  byId("meal-builder-dialog").close();
  persist();
  toast(`${entries.length} ${entries.length === 1 ? "food" : "foods"} added to ${meal}.`);
});
$("#create-food").addEventListener("click", () => {
  byId("food-picker-dialog").close();
  openFoodEditor(null, true);
});
$("#scan-barcode").addEventListener("click", async () => {
  showDialog(byId("barcode-dialog"));
  const message = $("#barcode-message");
  if (window.AndroidBridge?.scanBarcode) {
    window.AndroidBridge.scanBarcode();
    return;
  }
  message.textContent = "Point the camera at a product barcode, or enter its code below.";
  if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) {
    message.textContent = "Barcode scanning is not supported in this browser. Enter the code below or create a food instead.";
    return;
  }
  try {
    const supported = await BarcodeDetector.getSupportedFormats();
    const formats = supported.filter(format => format !== "unknown");
    if (!formats.length) throw new Error("This browser reports no supported barcode formats.");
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
$("#barcode-manual-form").addEventListener("submit", event => {
  event.preventDefault();
  const input = event.currentTarget.elements.rawBarcode;
  const code = String(input.value || "").trim();
  if (!extractProductGtin(code)) {
    toast("Enter a valid supported product barcode.");
    input.focus();
    return;
  }
  event.currentTarget.reset();
  importBarcodeFood(code);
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
  if (byId("barcode-dialog").open) byId("barcode-dialog").close();
  const productCode = extractProductGtin(barcode);
  if (!productCode) {
    prepareManualFoodFromBarcode("", "No supported product barcode was found in that code.");
    return;
  }
  const existing = db.foods.find(food => food.barcode === productCode);
  if (existing) { openFoodAmount(existing); return; }
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(productCode)}.json?fields=product_name,brands,nutriments,allergens_tags,ingredients_text,labels_tags,serving_size,serving_quantity,serving_quantity_unit`);
    if (!response.ok) throw new Error("Food lookup failed.");
    const payload = await response.json();
    const product = payload.product;
    if (!product?.product_name || typeof product.nutriments !== "object") {
      prepareManualFoodFromBarcode(productCode, "Product data was not found. Enter the package label values to save it on this device.");
      return;
    }
    const nutrition = product.nutriments;
    const rawCalories = openFoodFactsEnergy(nutrition);
    const allergens = Array.isArray(product.allergens_tags) ? product.allergens_tags : [];
    const labels = Array.isArray(product.labels_tags) ? product.labels_tags : [];
    const dietaryClass = labels.includes("en:vegan") ? "vegan"
      : labels.includes("en:vegetarian") ? "vegetarian" : "unknown";
    const productNutrients = openFoodFactsNutrients(nutrition);
    const servingSizeGrams = openFoodFactsServingGrams(product);
    if (rawCalories === null && !Object.values(productNutrients).some(value => value !== null)) {
      prepareManualFoodFromBarcode(productCode, "No usable nutrition values were found. Enter the package label values to save it on this device.");
      return;
    }
    const food = {
      id: crypto.randomUUID(), name: product.product_name, brand: product.brands || "", barcode: productCode,
      calories: rawCalories, density: 1, nutritionSource: "Open Food Facts (community data; verify package)",
      allergens, allergensKnown: allergens.length > 0, ingredientsText: product.ingredients_text || "", dietaryClass,
      servingSizeGrams,
      servingSizeLabel: servingSizeGrams == null ? "" : String(product.serving_size || "").trim() || `${servingSizeGrams} g`,
      servingSizeSource: servingSizeGrams == null ? "" : "Open Food Facts (community data; verify package)",
      ...productNutrients
    };
    const picker = byId("food-picker-dialog");
    const returnToPicker = picker.open;
    if (returnToPicker) picker.close();
    openFoodEditor(food, returnToPicker, true);
    foodEditorNextAction = "amount";
  } catch (error) {
    console.error("Open Food Facts product lookup failed.", error);
    prepareManualFoodFromBarcode(productCode, "Could not look up this code. Enter the package label values; the food will be saved locally.");
  }
}
function prepareManualFoodFromBarcode(barcode, message) {
  const picker = byId("food-picker-dialog");
  const scanner = byId("barcode-dialog");
  const returnToPicker = picker.open;
  if (scanner.open) scanner.close();
  if (picker.open) picker.close();
  openFoodEditor(null, returnToPicker);
  const form = $("#food-form");
  form.elements.barcode.value = barcode;
  form.elements.nutritionSource.value = barcode ? "Package label / barcode lookup" : "Package label";
  foodEditorNextAction = barcode ? "amount" : null;
  updateFoodSourceDetails({
    barcode,
    nutritionSource: form.elements.nutritionSource.value
  });
  form.elements.name.focus({ preventScroll: true });
  toast(message);
}
function openFoodAmount(food) {
  if (food.calories != null && (!Number.isFinite(Number(food.calories)) || Number(food.calories) < 0)) {
    toast("This food has an invalid energy value. Correct it using a trusted label or source.");
    return;
  }
  if (!confirmFoodUse([food])) return;
  pendingFood = food;
  $("#food-amount-title").textContent = `Add ${food.name}`;
  const groupNote = idealFoodGroup(food.idealGroupId)
    ? ` · ${idealFoodGroupLabel(food.idealGroupId)} group${food.inheritedNutrients?.length ? ` supplies ${food.inheritedNutrients.length} missing values` : ""}`
    : "";
  $("#food-amount-info").textContent = `${food.nutritionSource || "Source not recorded"}${groupNote} · ${nutrientCompleteness(food)} · ${food.calories == null ? "Energy not reported" : "Energy reported"}. Always verify package ingredients and nutrition values; online data is not guaranteed accurate.`;
  const form = $("#food-amount-form");
  form.reset();
  const portions = foodPortionOptions(food);
  const modeField = byId("food-amount-mode-field");
  modeField.hidden = portions.length === 0;
  form.elements.amountMode.value = portions.length ? "portions" : "grams";
  form.elements.portionSize.innerHTML = portions.map((portion, index) =>
    `<option value="${index}">${safe(portion.label)} — ${formatGrams(portion.grams)} g</option>`
  ).join("");
  form.elements.portionCount.value = "1";
  updateFoodAmountMode();
  showDialog(byId("food-amount-dialog"));
}
function foodPortionOptions(food) {
  if (food.isIdealFood) {
    return Array.isArray(food.portionSizes)
      ? food.portionSizes.filter(portion => portion && String(portion.label || "").trim() &&
          Number.isFinite(Number(portion.grams)) && Number(portion.grams) > 0)
        .map(portion => ({
          label: String(portion.label).trim(),
          grams: Number(portion.grams),
          source: String(food.portionSource || "Food portion source")
        }))
      : [];
  }
  const servingGrams = Number(food.servingSizeGrams);
  if (Number.isFinite(servingGrams) && servingGrams > 0) {
    return [{
      label: String(food.servingSizeLabel || "").trim() || "Package serving",
      grams: servingGrams,
      source: String(food.servingSizeSource || food.nutritionSource || "Package label")
    }];
  }
  return [];
}
function formatGrams(grams) {
  return Number(grams.toFixed(2)).toLocaleString(undefined, { maximumFractionDigits: 2 });
}
function updateFoodAmountMode() {
  const form = $("#food-amount-form");
  const byPortions = form.elements.amountMode.value === "portions";
  byId("food-amount-grams-field").hidden = byPortions;
  byId("food-portion-fields").hidden = !byPortions;
  form.elements.grams.required = !byPortions;
  form.elements.portionCount.required = byPortions;
  if (!byPortions || !pendingFood) return;
  const portions = foodPortionOptions(pendingFood);
  const portion = portions[Number(form.elements.portionSize.value)];
  const count = Number(form.elements.portionCount.value);
  byId("food-portion-summary").textContent = portion && Number.isFinite(count) && count > 0
    ? `${count} × ${portion.label} (${formatGrams(portion.grams)} g each) = ${formatGrams(count * portion.grams)} g. ${portion.source}.`
    : "Enter a valid number of portions.";
}
function updateFoodSourceDetails(food) {
  const allergens = Array.isArray(food.allergens) ? food.allergens.join(", ") : String(food.allergens || "");
  const ingredients = String(food.ingredientsText || "");
  byId("food-barcode-value").textContent = String(food.barcode || "Not recorded");
  byId("food-source-value").textContent = String(food.nutritionSource || "Not recorded");
  byId("food-serving-value").textContent = Number(food.servingSizeGrams) > 0
    ? `${String(food.servingSizeLabel || "Package serving")} · ${formatGrams(Number(food.servingSizeGrams))} g${food.servingSizeSource ? ` · ${food.servingSizeSource}` : ""}`
    : "Not recorded";
  byId("food-ingredients-value").textContent = ingredients || "Not recorded";
  byId("food-allergens-value").textContent = allergens || "Not recorded";
  const group = idealFoodGroup(food.idealGroupId);
  const inherited = Array.isArray(food.inheritedNutrients)
    ? food.inheritedNutrients.map(key => NUTRIENTS.find(nutrient => nutrient.key === key)?.label).filter(Boolean)
    : [];
  byId("food-group-source-value").innerHTML = group
    ? `${safe(group.label)}${inherited.length ? ` · ${safe(inherited.join(", "))} from group` : ""} · ${idealFoodGroupSourceMarkup(group)}`
    : "Not used";
  const source = String(food.nutritionSource || "");
  const hasSourceDetails = source && !["food-label", "usda", "other"].includes(source);
  byId("food-source-details").hidden = !food.barcode && !hasSourceDetails && !food.servingSizeGrams && !ingredients && !allergens && !group;
}
function openFoodEditor(food = null, returnToPicker = false, isNewFood = false) {
  const form = $("#food-form");
  form.reset();
  renderFoodTaxonomyFields();
  editingFoodId = food && !isNewFood ? String(food.id) : null;
  foodEditorReturnsToPicker = returnToPicker;
  foodEditorNextAction = null;
  foodEditorInheritedNutrients = new Set(
    Array.isArray(food?.inheritedNutrients)
      ? food.inheritedNutrients.filter(key => NUTRIENTS.some(nutrient => nutrient.key === key))
      : []
  );
  byId("food-dialog-title").textContent = food ? "Edit food" : "New food";
  byId("food-save-button").textContent = food ? "Save changes" : "Save food";
  if (food) {
    for (const [key, value] of Object.entries(food)) {
      const field = form.elements.namedItem(key);
      if (field) {
        field.value = Array.isArray(value) ? value.join(", ") : value ?? "";
      }
    }
    form.elements.category.value = food.category ? foodCategory(food).id : "";
    updateFoodSubcategoryOptions(food.category ? foodSubcategory(food).id : "");
    updateFoodGroupOptions(idealFoodGroup(food.idealGroupId) ? food.idealGroupId : "");
    for (const nutrient of NUTRIENTS.filter(item => ["other", "mineral", "vitamin"].includes(item.group))) {
      const field = form.elements.namedItem(`nutrient-${nutrient.key}`);
      if (field) field.value = food[nutrient.key] ?? "";
    }
  } else {
    updateFoodSubcategoryOptions();
  }
  renderFoodGroupSummary(form);
  updateFoodSourceDetails(food || {
    barcode: form.elements.barcode.value,
    nutritionSource: form.elements.nutritionSource.value
  });
  showDialog(byId("food-dialog"));
}
function updateIdealFoodSubcategoryOptions(selectedId = "") {
  const form = $("#ideal-food-form");
  const category = FOOD_CATEGORIES.find(item => item.id === form.elements.category.value) || FOOD_CATEGORIES[0];
  form.elements.subcategory.innerHTML = category.subcategories.map(subcategory =>
    `<option value="${safe(subcategory.id)}">${safe(subcategory.label)}</option>`
  ).join("");
  form.elements.subcategory.value = category.subcategories.some(item => item.id === selectedId)
    ? selectedId
    : category.subcategories[0].id;
}
function openIdealFoodEditor(group = null) {
  const form = $("#ideal-food-form");
  form.reset();
  editingIdealFoodGroupId = group ? String(group.id) : null;
  returnToIdealFoodManager = byId("ideal-food-manager-dialog").open;
  if (returnToIdealFoodManager) byId("ideal-food-manager-dialog").close();
  byId("ideal-food-editor-title").textContent = group ? "Edit ideal food" : "Create ideal food";
  byId("ideal-food-editor-save").textContent = group ? "Save changes" : "Save ideal food";
  form.elements.category.innerHTML = FOOD_CATEGORIES.map(category =>
    `<option value="${safe(category.id)}">${safe(category.label)}</option>`
  ).join("");
  form.elements.icon.innerHTML = Object.keys(APP_ICON_SHAPES).map(icon =>
    `<option value="${safe(icon)}">${safe(icon[0].toUpperCase() + icon.slice(1))}</option>`
  ).join("");
  $("#ideal-food-nutrient-fields").innerHTML = nutrientFieldsMarkup();
  form.elements.category.value = group?.category || FOOD_CATEGORIES[0].id;
  updateIdealFoodSubcategoryOptions(group?.subcategory || "");
  if (group) {
    form.elements.name.value = group.label;
    form.elements.icon.value = Object.hasOwn(APP_ICON_SHAPES, group.icon) ? group.icon : FOOD_CATEGORIES[0].icon;
    for (const nutrient of NUTRIENTS) {
      const field = foodFormNutrientField(form, nutrient.key);
      if (field) field.value = group.nutrients?.[nutrient.key] ?? "";
    }
  } else {
    form.elements.icon.value = FOOD_CATEGORIES[0].icon;
  }
  showDialog(byId("ideal-food-editor-dialog"));
}
function saveIdealFoodGroup(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = foodFormNutrients(form);
  const categoryId = String(form.elements.category.value || "");
  const subcategoryId = String(form.elements.subcategory.value || "");
  const category = FOOD_CATEGORIES.find(item => item.id === categoryId);
  const validSubcategory = category?.subcategories.some(item => item.id === subcategoryId);
  const icon = String(form.elements.icon.value || "");
  const name = String(form.elements.name.value || "").trim();
  const numericValues = Object.values(values).filter(value => value != null);
  if (!name || !validSubcategory || !Object.hasOwn(APP_ICON_SHAPES, icon) ||
      !numericValues.length || numericValues.some(value => !Number.isFinite(value) || value < 0)) {
    toast("Enter a name, valid category, icon, and at least one non-negative nutrition value.");
    return;
  }
  const current = editingIdealFoodGroupId ? idealFoodGroup(editingIdealFoodGroupId) : null;
  if (editingIdealFoodGroupId && !current) {
    toast("This ideal food is no longer available to edit.");
    byId("ideal-food-editor-dialog").close();
    return;
  }
  const originalSource = current?.originalSource || (current?.source ? {
    source: current.source,
    sourceDataset: current.sourceDataset,
    sourceName: current.sourceName,
    sourceFdcId: current.sourceFdcId
  } : undefined);
  const savedGroup = {
    id: current?.id || `custom-${crypto.randomUUID()}`,
    label: name,
    category: categoryId,
    subcategory: subcategoryId,
    icon,
    source: null,
    sourceName: null,
    sourceFdcId: null,
    sourceDataset: current ? "User-edited ideal profile" : "User-defined ideal profile",
    originalSource,
    nutrients: values
  };
  if (!Array.isArray(db.idealFoodGroups)) db.idealFoodGroups = [];
  const savedIndex = db.idealFoodGroups.findIndex(group => String(group.id) === String(savedGroup.id));
  if (savedIndex >= 0) db.idealFoodGroups[savedIndex] = savedGroup;
  else db.idealFoodGroups.push(savedGroup);
  editingIdealFoodGroupId = null;
  returnToIdealFoodManager = false;
  byId("ideal-food-editor-dialog").close();
  renderFoodTaxonomyFields();
  renderFoodPicker();
  persist();
  toast(current ? "Ideal food updated." : "Ideal food created.");
  openIdealFoodManager();
}
function parseGrams(value) {
  return Number(String(value ?? "").trim().replace(",", "."));
}
function updateRecipeDiarySaveButton() {
  const amounts = [...byId("recipe-amount-ingredients").querySelectorAll("[data-recipe-diary-grams]")];
  const legacyAmount = byId("recipe-amount-form").elements.grams;
  const hasIngredients = amounts.length > 0;
  byId("save-recipe-diary").disabled = hasIngredients
    ? amounts.some(input => !(parseGrams(input.value) > 0))
    : !(parseGrams(legacyAmount.value) > 0);
}
function renderRecipeAmountIngredients() {
  const ingredients = pendingRecipe?.ingredients || [];
  const hasIngredients = ingredients.length > 0;
  byId("recipe-portion-controls").hidden = !hasIngredients;
  byId("recipe-amount-legacy-field").hidden = hasIngredients;
  byId("recipe-amount-form").elements.grams.required = !hasIngredients;
  byId("recipe-portion-count").textContent = String(recipePortionCount);
  byId("recipe-amount-ingredients").innerHTML = ingredients.map((ingredient, index) => {
    const food = db.foods.find(item => String(item.id) === String(ingredient.foodId)) || ingredient.foodSnapshot;
    const name = food?.name || ingredient.foodName || "Food";
    return `<label class="recipe-ingredient-amount">${safe(name)}<input type="text" inputmode="decimal" pattern="[0-9]+([.,][0-9]+)?" data-recipe-diary-grams="${index}" value="${safe(formatGrams(Number(ingredient.grams) || 0))}" aria-label="${safe(name)} grams"></label>`;
  }).join("");
  updateRecipeDiarySaveButton();
}
function changeRecipePortions(change) {
  const nextCount = Math.max(1, recipePortionCount + change);
  if (nextCount === recipePortionCount) return;
  const factor = nextCount / recipePortionCount;
  byId("recipe-amount-ingredients").querySelectorAll("[data-recipe-diary-grams]").forEach(input => {
    const current = parseGrams(input.value);
    if (current > 0) input.value = formatGrams(current * factor);
  });
  recipePortionCount = nextCount;
  byId("recipe-portion-count").textContent = String(recipePortionCount);
  updateRecipeDiarySaveButton();
}
function openRecipeAmount(recipe) {
  if (recipe.calories != null && (!Number.isFinite(Number(recipe.calories)) || Number(recipe.calories) < 0)) {
    toast("This recipe has an invalid energy value. Review its ingredient data.");
    return;
  }
  const ingredientFoods = (recipe.ingredients || [])
    .map(item => db.foods.find(food => food.id === item.foodId) || item.foodSnapshot).filter(Boolean);
  if (!confirmFoodUse(ingredientFoods.length ? ingredientFoods : [recipe])) return;
  pendingRecipe = recipe;
  $("#recipe-amount-title").textContent = `Add ${recipe.name}`;
  const form = $("#recipe-amount-form");
  form.reset();
  form.elements.meal.value = "Lunch";
  form.elements.grams.value = "100";
  recipePortionCount = 1;
  renderRecipeAmountIngredients();
  showDialog(byId("recipe-amount-dialog"));
}
renderFoodTaxonomyFields();
$("#food-nutrient-fields").innerHTML = nutrientFieldsMarkup();
const foodForm = $("#food-form");
const reconcileFoodGroup = () => {
  const group = idealFoodGroup(foodForm.elements.idealGroupId.value);
  if (group && (group.category !== foodForm.elements.category.value ||
      group.subcategory !== foodForm.elements.subcategory.value)) {
    foodForm.elements.idealGroupId.value = "";
    applyFoodGroupToForm(foodForm, null);
  }
};
foodForm.elements.category.addEventListener("change", () => {
  const previousGroup = idealFoodGroup(foodForm.elements.idealGroupId.value);
  updateFoodSubcategoryOptions();
  updateFoodGroupOptions(previousGroup?.category === foodForm.elements.category.value ? previousGroup.id : "");
  if (previousGroup && previousGroup.category !== foodForm.elements.category.value) {
    applyFoodGroupToForm(foodForm, null);
  }
  reconcileFoodGroup();
});
foodForm.elements.subcategory.addEventListener("change", () => {
  const category = FOOD_CATEGORIES.find(item => item.id === foodForm.elements.category.value) || FOOD_CATEGORIES[0];
  const subcategory = category.subcategories.find(item => item.id === foodForm.elements.subcategory.value) || category.subcategories[0];
  $("#food-subcategory-icon").innerHTML = iconMarkup(subcategory.icon);
  reconcileFoodGroup();
});
foodForm.elements.idealGroupId.addEventListener("change", event => {
  applyFoodGroupToForm(foodForm, idealFoodGroup(event.target.value) || null);
});
foodForm.addEventListener("input", event => {
  const name = event.target.name || "";
  const key = name.startsWith("nutrient-") ? name.slice("nutrient-".length) : name;
  if (foodEditorInheritedNutrients.delete(key)) renderFoodGroupSummary(foodForm);
});
$("#food-form").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.currentTarget;
  const f = new FormData(form);
  const existing = editingFoodId
    ? db.foods.find(item => String(item.id) === editingFoodId)
    : null;
  if (editingFoodId && !existing) {
    toast("This saved food is no longer available to edit.");
    byId("food-dialog").close();
    return;
  }
  const optionalNumber = value => value == null || value === "" ? null : Number(value);
  const allergens = String(f.get("allergens") || "").split(",").map(value => value.trim()).filter(Boolean);
  const categoryId = String(f.get("category") || "");
  const selectedGroupId = String(f.get("idealGroupId") || "");
  const selectedGroup = idealFoodGroup(selectedGroupId);
  const groupMatchesCategory = !selectedGroupId || Boolean(selectedGroup &&
    selectedGroup.category === categoryId &&
    selectedGroup.subcategory === String(f.get("subcategory") || ""));
  if (!FOOD_CATEGORIES.some(category => category.id === categoryId) || !groupMatchesCategory) {
    toast("Choose a valid food category and ideal group.");
    return;
  }
  const food = {
    id: existing?.id || crypto.randomUUID(), name: String(f.get("name") || "").trim(),
    brand: String(f.get("brand") || "").trim(),
    category: categoryId,
    subcategory: foodSubcategory({ category: categoryId, subcategory: f.get("subcategory") }).id,
    idealGroupId: selectedGroup?.id || undefined,
    idealSource: selectedGroup ? String(f.get("idealSource") || "") : undefined,
    inheritedNutrients: selectedGroup ? [...foodEditorInheritedNutrients] : [],
    icon: FOOD_ICONS.includes(f.get("icon")) ? String(f.get("icon")) : "",
    barcode: String(f.get("barcode") || "") || undefined, calories: optionalNumber(f.get("calories")),
    protein: optionalNumber(f.get("protein")), carbs: optionalNumber(f.get("carbs")),
    fat: optionalNumber(f.get("fat")), fiber: optionalNumber(f.get("fiber")),
    density: Number(f.get("density")), allergens,
    allergensKnown: Boolean(allergens.length || (existing?.allergensKnown && !String(f.get("allergens") || "").trim())),
    ingredientsText: String(f.get("ingredientsText") || "").trim(),
    dietaryClass: f.get("dietaryClass"), nutritionSource: f.get("nutritionSource"),
    servingSizeGrams: optionalNumber(f.get("servingSizeGrams")),
    servingSizeLabel: String(f.get("servingSizeLabel") || "").trim(),
    servingSizeSource: optionalNumber(f.get("servingSizeGrams")) == null ? "" : String(f.get("nutritionSource") || "Package label"),
    ...Object.fromEntries(NUTRIENTS.filter(item => ["other", "mineral", "vitamin"].includes(item.group)).map(item => [
      item.key, optionalNumber(f.get(`nutrient-${item.key}`))
    ]))
  };
  const numericValues = NUTRIENTS.filter(item => item.key !== "calories" || food.calories != null)
    .map(item => food[item.key]).filter(value => value != null);
  if (!food.name || !Number.isFinite(food.density) || food.density <= 0 ||
      (food.servingSizeGrams != null && (!Number.isFinite(food.servingSizeGrams) || food.servingSizeGrams <= 0)) ||
      numericValues.some(value => !Number.isFinite(value) || value < 0)) {
    toast("Enter a valid food name, positive density, and non-negative nutrition values.");
    return;
  }
  const wasEditing = Boolean(existing);
  const previousFood = existing ? { ...existing } : null;
  if (existing) Object.assign(existing, food);
  else db.foods.push(food);
  const returnToPicker = foodEditorReturnsToPicker;
  const nextAction = foodEditorNextAction;
  const savedFood = existing || food;
  try {
    persist();
  } catch (error) {
    if (!(error instanceof Error && error.name === "LocalStorageWriteError")) throw error;
    const savedIndex = db.foods.findIndex(item => String(item.id) === String(food.id));
    if (previousFood && savedIndex >= 0) db.foods[savedIndex] = previousFood;
    else if (!previousFood && savedIndex >= 0) db.foods.splice(savedIndex, 1);
    render();
    return;
  }
  if (returnToPicker) {
    $("#food-picker-search").value = "";
    activeFoodCategory = "all";
    activeFoodSubcategory = "all";
    renderFoodPicker();
  }
  editingFoodId = null;
  foodEditorReturnsToPicker = false;
  foodEditorNextAction = null;
  foodEditorInheritedNutrients.clear();
  form.reset();
  byId("food-dialog").close();
  toast(wasEditing ? "Food updated." : "Food saved.");
  if (nextAction === "amount") {
    openFoodAmount(savedFood);
  } else if (returnToPicker) {
    showDialog(byId("food-picker-dialog"));
  }
});
$("#food-amount-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!pendingFood) return;
  const form = new FormData(e.currentTarget);
  let grams = Number(form.get("grams"));
  if (form.get("amountMode") === "portions") {
    const portion = foodPortionOptions(pendingFood)[Number(form.get("portionSize"))];
    const count = Number(form.get("portionCount"));
    grams = portion && Number.isFinite(count) && count > 0 ? count * portion.grams : NaN;
  }
  if (!Number.isFinite(grams) || !(grams > 0)) {
    toast("Enter a valid food amount or number of portions.");
    return;
  }
  db.diary.push(foodDiaryEntry(
    pendingFood, grams, String(form.get("meal")),
    String(form.get("mealStartTime") || ""), String(form.get("mealEndTime") || "")
  ));
  e.currentTarget.reset(); byId("food-amount-dialog").close(); pendingFood = null; persist();
});
const foodAmountForm = $("#food-amount-form");
foodAmountForm.elements.amountMode.addEventListener("change", updateFoodAmountMode);
foodAmountForm.elements.portionSize.addEventListener("change", updateFoodAmountMode);
foodAmountForm.elements.portionCount.addEventListener("input", updateFoodAmountMode);
function openDiaryEntry(entry) {
  activeDiaryEntryId = String(entry.id);
  byId("diary-entry-title").textContent = entry.name;
  byId("diary-entry-info").textContent = `${entry.meal || "Other"} · ${entry.date}`;
  $("#diary-entry-form").elements.grams.value = formatGrams(Number(entry.grams));
  byId("diary-entry-nutrients").innerHTML = NUTRIENTS.map(nutrient => {
    const rawValue = entry[nutrient.key];
    const value = rawValue == null || rawValue === "" || !Number.isFinite(Number(rawValue))
      ? "Not reported"
      : `${Number(Number(rawValue).toFixed(2))} ${nutrient.unit}`;
    return `<div class="nutrient-row"><strong>${nutrientInfoButton(nutrient)}${safe(nutrient.label)}</strong><span>${safe(value)}</span></div>`;
  }).join("");
  const allergens = Array.isArray(entry.allergens) ? entry.allergens.join(", ") : String(entry.allergens || "");
  const ingredients = String(entry.ingredientsText || "");
  byId("diary-entry-barcode").textContent = String(entry.barcode || "Not recorded");
  byId("diary-entry-source-value").textContent = String(entry.nutritionSource || "Not recorded");
  byId("diary-entry-ingredients").textContent = ingredients || "Not recorded";
  byId("diary-entry-allergens").textContent = allergens || "Not recorded";
  const source = String(entry.nutritionSource || "");
  const hasSourceDetails = source && !["food-label", "usda", "other"].includes(source);
  byId("diary-entry-source").hidden = !entry.barcode && !hasSourceDetails && !ingredients && !allergens;
  showDialog(byId("diary-entry-dialog"));
}
$("#diary-entry-form").addEventListener("submit", event => {
  event.preventDefault();
  const entryIndex = db.diary.findIndex(item => String(item.id) === activeDiaryEntryId);
  const grams = parseGrams(event.currentTarget.elements.grams.value);
  if (entryIndex < 0) {
    byId("diary-entry-dialog").close();
    toast("This diary entry is no longer available.");
    return;
  }
  if (!Number.isFinite(grams) || grams <= 0 || !Number.isFinite(Number(db.diary[entryIndex].grams)) || Number(db.diary[entryIndex].grams) <= 0) {
    toast("Enter a valid quantity greater than zero.");
    return;
  }
  db.diary[entryIndex] = scaleDiaryEntry(db.diary[entryIndex], grams);
  byId("diary-entry-dialog").close();
  activeDiaryEntryId = null;
  persist();
  toast("Diary quantity updated.");
});
byId("delete-diary-entry").addEventListener("click", () => {
  if (activeDiaryEntryId == null) return;
  db.diary = db.diary.filter(item => String(item.id) !== activeDiaryEntryId);
  byId("diary-entry-dialog").close();
  activeDiaryEntryId = null;
  persist();
  toast("Food removed from the diary.");
});
$("#walk-form").addEventListener("input", updateWalkEstimatePreview);
$("#walk-form").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.currentTarget;
  const values = new FormData(form);
  const distance = Number(values.get("distance"));
  const date = String(values.get("date") || "");
  const existing = activeWalkId
    ? db.walks.find(item => String(item.id) === activeWalkId)
    : null;
  if (activeWalkId && !existing) {
    toast("This walk is no longer available to edit.");
    byId("walk-dialog").close();
    activeWalkId = null;
    return;
  }
  if (!isValidDateKey(date)) {
    toast("Enter a valid date for this walk.");
    return;
  }
  let estimate;
  try {
    estimate = walkingSessionEstimate(distance, values.get("duration"), values.get("slope"));
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    toast("Enter a positive distance and duration, and a slope from 0 to 20%.");
    return;
  }
  const calories = walkCalories(db.profile.weight, distance, estimate.durationMinutes, estimate.elevationGainMeters);
  const walk = {
    ...existing,
    id: existing?.id || crypto.randomUUID(), date, distance,
    duration: estimate.durationMinutes, durationEstimated: estimate.durationEstimated,
    slope: estimate.slopePercent, elevation: estimate.elevationGainMeters,
    steps: Number(values.get("steps") || 0), calories
  };
  if (existing) {
    db.walks = db.walks.map(item => item === existing ? walk : item);
  } else {
    db.walks.push(walk);
  }
  const wasEditing = Boolean(existing);
  activeWalkId = null;
  form.reset();
  updateWalkEstimatePreview();
  byId("walk-dialog").close();
  persist();
  toast(wasEditing ? "Walk updated." : "Walk saved.");
});
$("#delete-walk").addEventListener("click", () => {
  if (activeWalkId == null) return;
  const walk = db.walks.find(item => String(item.id) === activeWalkId);
  if (!walk) {
    toast("This walk is no longer available to delete.");
    byId("walk-dialog").close();
    activeWalkId = null;
    return;
  }
  if (!window.confirm(`Delete the ${walk.distance} km walk from ${walk.date}?`)) return;
  db.walks = db.walks.filter(item => String(item.id) !== activeWalkId);
  activeWalkId = null;
  byId("walk-dialog").close();
  persist();
  toast("Walk deleted.");
});
$("#profile-form").addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.currentTarget);
  const weight = +f.get("weight");
  const dateOfBirth = String(f.get("dateOfBirth") || "");
  const age = ageFromDateOfBirth(dateOfBirth, today);
  if (age == null || age < 13 || age > 120) {
    toast("Enter a valid date of birth for ages 13–120.");
    return;
  }
  if (f.get("plan") === "lose" && !(Number(f.get("target")) > 0 && Number(f.get("target")) < weight)) {
    toast("Enter a target weight below your current weight.");
    return;
  }
  if (f.get("plan") === "manual" && !(Number(f.get("limit")) > 0)) { toast("Enter a valid daily calorie target."); return; }
  db.profile = { ...db.profile, name: f.get("name").trim(), dateOfBirth, age, sex: f.get("sex"), height: +f.get("height"), weight, target: f.get("plan") === "maintain" ? weight : Number(f.get("target") || db.profile.target), plan: f.get("plan"), limit: f.has("limit") ? +f.get("limit") : db.profile.limit };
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
$("#recipe-portion-controls").addEventListener("click", event => {
  const button = event.target.closest("[data-recipe-portion]");
  if (button) changeRecipePortions(Number(button.dataset.recipePortion));
});
$("#recipe-amount-ingredients").addEventListener("input", updateRecipeDiarySaveButton);
$("#recipe-amount-form").elements.grams.addEventListener("input", updateRecipeDiarySaveButton);
$("#recipe-form").addEventListener("input", event => {
  if (event.target.matches("[data-recipe-grams]")) recipeDraft[Number(event.target.dataset.recipeGrams)].grams = event.target.value;
  $("#save-recipe").disabled = !$("#recipe-form").elements.name.value.trim() || !recipeDraft.length || recipeDraft.some(item => !(Number(item.grams) > 0));
});
$("#recipe-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = new FormData(e.currentTarget).get("name").trim();
  const ingredients = recipeDraft.map(item => {
    const food = db.foods.find(entry => entry.id === item.foodId);
    return { foodId: item.foodId, foodName: food?.name || "Food", grams: Number(item.grams) };
  }).filter(item => item.grams > 0);
  const totalWeightGrams = ingredients.reduce((sum, item) => sum + item.grams, 0);
  const totals = {};
  for (const nutrient of NUTRIENTS) {
    const contributions = ingredients.map(item => {
      const food = db.foods.find(entry => entry.id === item.foodId);
      const value = food?.[nutrient.key];
      return value == null || value === "" || !Number.isFinite(Number(value))
        ? null
        : Number(value) * item.grams / 100;
    });
    totals[nutrient.key] = contributions.some(value => value === null)
      ? null
      : contributions.reduce((sum, value) => sum + value, 0);
  }
  if (!name || !ingredients.length || !(totalWeightGrams > 0)) return;
  const ingredientFoods = ingredients.map(item => db.foods.find(food => food.id === item.foodId)).filter(Boolean);
  const dietClasses = new Set(ingredientFoods.map(food => food.dietaryClass));
  const dietaryClass = dietClasses.size === 1 ? [...dietClasses][0] : "unknown";
  db.recipes.push({
    id: crypto.randomUUID(), name, ...totals, totalWeightGrams, ingredients, dietaryClass,
    nutritionSource: "Calculated from saved ingredient values",
    allergens: [...new Set(ingredientFoods.flatMap(food => Array.isArray(food.allergens) ? food.allergens : []))],
    allergensKnown: ingredientFoods.length > 0 && ingredientFoods.every(food => food.allergensKnown)
  });
  byId("recipe-dialog").close(); persist(); toast("Recipe saved.");
});
$("#recipe-amount-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!pendingRecipe) return;
  const formElement = e.currentTarget;
  const form = new FormData(formElement);
  const ingredientInputs = [...byId("recipe-amount-ingredients").querySelectorAll("[data-recipe-diary-grams]")];
  const ingredientAmounts = ingredientInputs.map(input => parseGrams(input.value));
  if (ingredientAmounts.some(amount => !(amount > 0))) {
    toast("Enter a positive amount for every recipe ingredient.");
    return;
  }
  const grams = ingredientInputs.length
    ? ingredientAmounts.reduce((sum, amount) => sum + amount, 0)
    : parseGrams(form.get("grams"));
  if (!(grams > 0)) {
    toast("Enter a valid recipe amount.");
    return;
  }
  db.diary.push(recipeDiaryEntry(
    pendingRecipe, grams, String(form.get("meal")),
    String(form.get("mealStartTime") || ""), String(form.get("mealEndTime") || ""),
    ingredientInputs.length ? ingredientAmounts : null
  ));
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
$("#shopping-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#shopping-name").value.trim();
  if (!name) {
    toast("Enter an item for the shopping list.");
    return;
  }
  if (!Array.isArray(db.shopping)) db.shopping = [];
  db.shopping.push({ id: crypto.randomUUID(), name, recurring: $("#shopping-recurring").checked, checked: false });
  $("#shopping-name").value = "";
  persist();
});
$("#save-note").addEventListener("click", () => { db.note = $("#notes").value; persist(); toast("Note saved."); });
$("#readd-recurring").addEventListener("click", () => {
  if (!Array.isArray(db.shopping)) db.shopping = [];
  db.shopping.filter(item => item.recurring).forEach(item => db.shopping.push({
    ...item, id: crypto.randomUUID(), checked: false
  }));
  persist();
});
$("#clear-completed-shopping").addEventListener("click", () => {
  const items = Array.isArray(db.shopping) ? db.shopping : [];
  const completed = items.filter(item => item.checked).length;
  if (!completed) return;
  db.shopping = items.filter(item => !item.checked);
  persist();
  toast(`${completed} purchased ${completed === 1 ? "item removed" : "items removed"}.`);
});
document.addEventListener("click", e => {
  const deleteMeal = e.target.closest("[data-delete-meal]");
  if (deleteMeal) {
    const meal = deleteMeal.dataset.deleteMeal;
    if (!window.confirm(`Delete every food in ${meal} from ${selectedDay()}?`)) return;
    db.diary = db.diary.filter(entry => !(entry.date === selectedDay() && entry.meal === meal));
    expandedMeals.delete(meal);
    persist();
    toast(`${meal} deleted from the diary.`);
    return;
  }
  const nutrientInfo = e.target.closest("[data-nutrient-info]");
  if (nutrientInfo) {
    const nutrient = NUTRIENTS.find(item => item.key === nutrientInfo.dataset.nutrientInfo);
    if (!nutrient) return;
    byId("nutrient-info-title").textContent = nutrient.label;
    byId("nutrient-info-description").textContent = nutrient.info;
    const source = byId("nutrient-info-source");
    source.href = nutrient.source;
    source.textContent = `Official information (${new URL(nutrient.source).hostname})`;
    openDialog("nutrient-info-dialog");
    return;
  }
  const diaryWalkDelete = e.target.closest("[data-delete-walk]");
  if (diaryWalkDelete) {
    const walk = db.walks.find(item => String(item.id) === String(diaryWalkDelete.dataset.deleteWalk));
    if (!walk) {
      toast("This walk is no longer available.");
      return;
    }
    if (!window.confirm(`Delete the ${walk.distance} km walk from ${walk.date}?`)) return;
    db.walks = db.walks.filter(item => String(item.id) !== String(walk.id));
    persist();
    toast("Walk deleted.");
    return;
  }
  const diaryWalkEdit = e.target.closest("[data-edit-walk]");
  if (diaryWalkEdit) {
    const walk = db.walks.find(item => String(item.id) === String(diaryWalkEdit.dataset.editWalk));
    if (walk) openWalkEditor(walk);
    else toast("This walk is no longer available to edit.");
    return;
  }
  const deleteFood = e.target.closest("[data-delete-food]");
  if (deleteFood) {
    const food = db.foods.find(item => String(item.id) === String(deleteFood.dataset.deleteFood));
    if (!food) {
      toast("This saved food is no longer available.");
      return;
    }
    if (!window.confirm(`Delete "${food.name}" from your food library? Existing diary entries stay saved. Recipes will keep a copy of the ingredient details.`)) return;
    const removedId = String(food.id);
    const foodSnapshot = {
      name: food.name, allergens: food.allergens, allergensKnown: food.allergensKnown,
      ingredientsText: food.ingredientsText, dietaryClass: food.dietaryClass
    };
    db.recipes = db.recipes.map(recipe => ({
      ...recipe,
      ingredients: (recipe.ingredients || []).map(ingredient =>
        String(ingredient.foodId) === removedId
          ? { ...ingredient, foodName: ingredient.foodName || food.name, foodSnapshot: ingredient.foodSnapshot || foodSnapshot }
          : ingredient
      )
    }));
    db.foods = db.foods.filter(item => String(item.id) !== removedId);
    persist();
    if (byId("recipe-dialog").open) renderRecipeBuilder();
    toast("Food deleted from the library.");
    return;
  }
  const editFood = e.target.closest("[data-edit-food]");
  if (editFood) {
    const food = db.foods.find(item => String(item.id) === String(editFood.dataset.editFood));
    if (food) {
      const returnToPicker = Boolean(editFood.closest("#food-picker-dialog"));
      if (returnToPicker) byId("food-picker-dialog").close();
      openFoodEditor(food, returnToPicker);
    }
    return;
  }
  const editIdealFood = e.target.closest("[data-edit-ideal-food]");
  if (editIdealFood) {
    const group = idealFoodGroup(editIdealFood.dataset.editIdealFood);
    if (group) openIdealFoodEditor(group);
    else toast("This ideal food is no longer available to edit.");
    return;
  }
  const diaryEntry = e.target.closest("[data-edit-log]");
  if (diaryEntry) {
    const entry = db.diary.find(item => String(item.id) === String(diaryEntry.dataset.editLog));
    if (entry) openDiaryEntry(entry);
    return;
  }
  const selectedFood = e.target.closest("[data-select-food], [data-log-food]");
  if (selectedFood) {
    const food = db.foods.find(item => String(item.id) === String(selectedFood.dataset.selectFood || selectedFood.dataset.logFood));
    if (food) { byId("food-picker-dialog").close(); openFoodAmount(food); }
  }
  const selectedIdealFood = e.target.closest("[data-select-ideal-group]");
  if (selectedIdealFood) {
    const group = idealFoodGroup(selectedIdealFood.dataset.selectIdealGroup);
    if (!group) {
      toast("This ideal food is no longer available.");
      return;
    }
    const picker = byId("food-picker-dialog");
    const manager = byId("ideal-food-manager-dialog");
    if (picker.open) picker.close();
    if (manager.open) manager.close();
    openFoodAmount(idealFoodAsDiaryFood(group));
    return;
  }
  const selectedRecipe = e.target.closest("[data-select-recipe]");
  if (selectedRecipe) {
    const recipe = db.recipes.find(item => String(item.id) === String(selectedRecipe.dataset.selectRecipe));
    if (recipe) { $("#food-picker-dialog").close(); openRecipeAmount(recipe); }
  }
  const addIngredient = e.target.closest("[data-add-recipe-food]");
  if (addIngredient) {
    const food = db.foods.find(item => String(item.id) === String(addIngredient.dataset.addRecipeFood));
    if (food && !recipeDraft.some(item => item.foodId === food.id)) recipeDraft.push({ foodId: food.id, grams: "100" });
    renderRecipeBuilder();
  }
  const removeIngredient = e.target.closest("[data-remove-recipe-food]");
  if (removeIngredient) { recipeDraft.splice(Number(removeIngredient.dataset.removeRecipeFood), 1); renderRecipeBuilder(); }
  const recipe = e.target.closest("[data-recipe]"); if (recipe) {
    const savedRecipe = db.recipes.find(x => String(x.id) === String(recipe.dataset.recipe));
    if (savedRecipe) openRecipeAmount(savedRecipe);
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
$("#import-backup-profile").addEventListener("click", () => $("#backup-file").click());
$("#backup-file").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (window.claifeHasLocalData && !window.confirm("Importing replaces all current Claife data on this device. Export a backup first if you want to keep it. Continue?")) return;
    commitImportedBackup(JSON.parse(await file.text()));
    if (byId("onboarding-dialog").open) byId("onboarding-dialog").close();
    toast("Backup imported.");
  } catch (error) {
    console.error("Could not import the Claife JSON backup.", error);
    toast("Could not complete import. Reload to check saved data.");
  } finally {
    event.target.value = "";
  }
});
function captureOnboardingFields() {
  for (const field of $("#onboarding-fields").querySelectorAll("[data-onboard]")) {
    const key = field.dataset.onboard;
    onboardingDraft[key] = field.type === "number" ? Number(field.value) : field.value;
  }
  onboardingDraft.age = ageFromDateOfBirth(onboardingDraft.dateOfBirth, today);
}
$("#onboarding-back").addEventListener("click", () => {
  captureOnboardingFields();
  onboardingStep = Math.max(0, onboardingStep - 1);
  renderOnboarding();
});
$("#onboarding-next").addEventListener("click", () => {
  captureOnboardingFields();
  if (onboardingStep === 0 && (!(onboardingDraft.age >= 13 && onboardingDraft.age <= 120) || !(onboardingDraft.height > 0) || !(onboardingDraft.weight > 0))) {
    toast("Check the date of birth, height and weight.");
    return;
  }
  if (onboardingStep === 1 && onboardingDraft.plan === "lose" &&
      !(onboardingDraft.target > 0 && onboardingDraft.target < onboardingDraft.weight)) {
    toast("Enter a target weight below your current weight.");
    return;
  }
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
  const estimates = {
    ...energy(toDate), bmi: bodyMassIndex(db.profile.weight, db.profile.height, profileWithCurrentAge(db.profile).age),
    formula: clinical.formula, referenceProfile: clinical.referenceProfile,
    iron: clinical.iron, monthsOnHormones: clinical.months
  };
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
let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  $("#install-app").textContent = "Install Claife";
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  toast("Claife was added to your device.");
});
$("#install-app").addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === "accepted") toast("Claife installation started.");
    deferredInstallPrompt = null;
    return;
  }
  const userAgent = navigator.userAgent || "";
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  const appleMobile = /iPhone|iPad|iPod/i.test(userAgent) || (platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const safari = /Safari/i.test(userAgent) && !/(CriOS|FxiOS|EdgiOS|OPiOS)/i.test(userAgent);
  const android = /Android/i.test(userAgent);
  let instructions;
  if (appleMobile && safari) {
    instructions = `<p>In Safari, tap <strong>Share</strong>, choose <strong>Add to Home Screen</strong>, then confirm with <strong>Add</strong>.</p><p>Open the saved icon while online once so the app shell can be cached. Feature availability can vary by iOS version.</p>`;
  } else if (appleMobile) {
    instructions = `<p>Browser installation support on Apple devices varies. For the most reliable Home Screen setup, open this page in <strong>Safari</strong>, tap <strong>Share</strong>, then choose <strong>Add to Home Screen</strong>.</p><p>Other browsers may offer a similar action, but Claife cannot guarantee that option is available.</p>`;
  } else if (android) {
    instructions = `<p>Open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. The exact label depends on the browser and version.</p>`;
  } else if (/Firefox/i.test(userAgent)) {
    instructions = `<p>Firefox desktop does not offer a consistent native PWA install flow on every platform. Bookmark this page, or use a Chromium-based browser if you want an installed app window.</p>`;
  } else {
    instructions = `<p>Open your browser menu and look for <strong>Install app</strong> or <strong>Add to Home screen</strong>. This option depends on browser, operating system and secure HTTPS hosting.</p>`;
  }
  $("#install-instructions").innerHTML = `<div class="install-help">${instructions}<p>Claife must be opened from its HTTPS website for web installation. Firefox and iOS browser capabilities differ; an install option is not available in every browser.</p></div>`;
  showDialog($("#install-dialog"));
});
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
const isCustomAndroidHtml = Boolean(window.AndroidBridge?.isCustomHtmlActive?.());
if (!isCustomAndroidHtml && location.protocol !== "file:" && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(error => {
  console.error("Could not register the Claife offline app shell.", error);
});
const DEFAULT_SITE_FOODS = [
  { key: "cocoa-puffed-ideali", name: "Cereali al cacao, riso soffiato Ideali", brand: "Ideali", category: "grains-pasta", subcategory: "flours-grains", icon: "grain", calories: 385, protein: 6.5, carbs: 80, fat: 4.5, fiber: 5.5, servingSizeGrams: 45, servingSizeLabel: "1 portion", servingSizeSource: "Typical portion estimate" },
  { key: "arabic-roll", name: "Panino arabo", category: "grains-pasta", subcategory: "bakery-bases", icon: "grain", calories: 275, protein: 9, carbs: 55, fat: 1.5, fiber: 2.5, servingSizeGrams: 100, servingSizeLabel: "1 panino", servingSizeSource: "Typical Italian bakery portion estimate" },
  { key: "oil-roll", name: "Panini all'olio", category: "grains-pasta", subcategory: "bakery-bases", icon: "grain", calories: 310, protein: 8, carbs: 52, fat: 7, fiber: 2.2, servingSizeGrams: 60, servingSizeLabel: "1 panino", servingSizeSource: "Typical Italian bakery portion estimate" },
  { key: "spighette", name: "Spighette", category: "grains-pasta", subcategory: "bakery-bases", icon: "grain", calories: 270, protein: 9, carbs: 54, fat: 1.5, fiber: 2.5, servingSizeGrams: 50, servingSizeLabel: "1 spighetta", servingSizeSource: "Typical Italian bakery portion estimate" },
  { key: "white-pizza", name: "Pizza bianca", category: "grains-pasta", subcategory: "bakery-bases", icon: "cake", calories: 290, protein: 8, carbs: 47, fat: 8, fiber: 2.5, servingSizeGrams: 100, servingSizeLabel: "1 portion", servingSizeSource: "Typical bakery portion estimate" },
  { key: "cooked-polenta", name: "Polenta cotta", category: "grains-pasta", subcategory: "flours-grains", icon: "grain", calories: 70, protein: 1.7, carbs: 15.5, fat: 0.4, fiber: 1.5, servingSizeGrams: 200, servingSizeLabel: "1 portion", servingSizeSource: "Typical portion estimate" },
  { key: "sciabo-slice", name: "Filoncino sciabo (fetta)", category: "grains-pasta", subcategory: "bakery-bases", icon: "grain", calories: 270, protein: 8.5, carbs: 56, fat: 1.5, fiber: 2.5, servingSizeGrams: 35, servingSizeLabel: "1 slice", servingSizeSource: "Typical Italian bakery portion estimate" },
  { key: "french-baguette-slice", name: "Baguette francese (fetta)", category: "grains-pasta", subcategory: "bakery-bases", icon: "grain", calories: 275, protein: 9, carbs: 57, fat: 1.5, fiber: 2.5, servingSizeGrams: 40, servingSizeLabel: "1 slice", servingSizeSource: "Typical bakery portion estimate" },
  { key: "cooked-broccoli", name: "Broccoli cotti", category: "vegetables", subcategory: "fresh-quick", icon: "leaf", calories: 35, protein: 2.4, carbs: 5.2, fat: 0.4, fiber: 3.3, servingSizeGrams: 150, servingSizeLabel: "1 portion", servingSizeSource: "Typical portion estimate" }
];
function ensureDefaultFoods() {
  const existing = new Set(db.foods.map(food => normalizedText(food.name)));
  for (const food of DEFAULT_SITE_FOODS) {
    if (existing.has(normalizedText(food.name))) continue;
    db.foods.push({
      ...food, id: `claife-standard-${food.key}`, density: 1, allergens: [], allergensKnown: false,
      dietaryClass: "unknown", nutritionSource: "Average reference values"
    });
    existing.add(normalizedText(food.name));
  }
}
ensureDefaultFoods();
try {
  localStorage.setItem(KEY, JSON.stringify(db));
} catch (error) {
  console.warn("Could not persist default food library items.", error);
}
render();
if (!db.profile.onboardingComplete) {
  onboardingDraft = { ...defaultProfile(), ...db.profile };
  renderOnboarding();
  showDialog(byId("onboarding-dialog"));
}
