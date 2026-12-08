const test = require("node:test");
const assert = require("node:assert/strict");
const {
  NUTRIENTS,
  dailyCalorieTarget,
  projectWeightGoal,
  bodyMassIndex,
  clinicalBmrEstimate,
  analyzeNutrients,
  openFoodFactsNutrients,
  openFoodFactsEnergy,
  openFoodFactsServingGrams,
  applyIdealFoodFallback,
  walkingCalories,
  walkingSessionEstimate,
  walkingActivitySummary,
  labRangeStatus,
  nutritionLabReview,
  ageFromDateOfBirth,
  isValidGtin,
  extractProductGtin,
  cycleStatistics,
  menstruationPrediction,
  fullBackup,
  isValidDateKey,
  upsertWeightEntry,
  buildMedicalReport,
  scaleDiaryEntry,
  explicitChromosomes
} = require("../web/domain.js");
require("../web/food-groups.js");

test("maintenance follows the estimate and weight loss uses a modest capped planning deficit", () => {
  assert.deepEqual(
    dailyCalorieTarget({ plan: "maintain" }, 2200, "F"),
    { mode: "maintain", calories: 2200 }
  );
  assert.deepEqual(
    dailyCalorieTarget({ plan: "lose", age: 30 }, 2200, "F"),
    { mode: "lose", calories: 1980, warning: "Planning estimate only; not a medical prescription." }
  );
});

test("legacy sustainable profiles infer maintenance or loss from target weight", () => {
  assert.equal(dailyCalorieTarget({ plan: "sustainable", weight: 70, target: 70 }, 2200, "F").calories, 2200);
  assert.equal(dailyCalorieTarget({ plan: "sustainable", age: 30, weight: 70, target: 60 }, 2200, "F").calories, 1980);
});

test("weight-loss target has no universal calorie floor", () => {
  assert.equal(dailyCalorieTarget({ plan: "lose", age: 30 }, 1300, "F").calories, 1170);
  assert.equal(dailyCalorieTarget({ plan: "lose", age: 30 }, 9000, "F").calories, 8500);
});

test("manual goal does not require TDEE while automatic goals remain unavailable without it", () => {
  assert.deepEqual(
    dailyCalorieTarget({ plan: "manual", limit: 1750 }, 2200, "M"),
    { mode: "manual", calories: 1750 }
  );
  assert.throws(() => dailyCalorieTarget({ plan: "manual", limit: 0 }, 2200, "F"), RangeError);
  assert.deepEqual(dailyCalorieTarget({ plan: "manual", limit: 1750 }, null), { mode: "manual", calories: 1750 });
  assert.equal(dailyCalorieTarget({ plan: "maintain" }, null).calories, null);
  assert.equal(dailyCalorieTarget({ plan: "lose", age: 17 }, 2200).calories, null);
});

test("BMR estimate requires an explicit adult equation coefficient; body-fat equation takes priority", () => {
  assert.equal(clinicalBmrEstimate({ age: 30, weight: 70, height: 170, sex: "female" }).bmr, 1452);
  assert.equal(clinicalBmrEstimate({ age: 30, weight: 70, height: 170, sex: "male" }).bmr, 1618);
  assert.equal(clinicalBmrEstimate({ age: 30, weight: 70, height: 170, sex: "other", isTrans: true, isOnHormones: true }).bmr, null);
  assert.equal(clinicalBmrEstimate({ age: 17, weight: 70, height: 170, sex: "female" }).bmr, null);
  const withBodyFat = clinicalBmrEstimate({ age: 30, weight: 70, height: 170, sex: "", bodyFatPercent: 25 });
  assert.equal(withBodyFat.bmr, 1504);
  assert.equal(withBodyFat.formula, "Katch–McArdle");
  assert.equal(clinicalBmrEstimate({ age: 30, weight: 70, sex: "", bodyFatPercent: 25 }).bmr, 1504);
});

test("age is derived from a valid birth date and respects whether the birthday has passed", () => {
  assert.equal(ageFromDateOfBirth("2000-06-15", "2026-06-14"), 25);
  assert.equal(ageFromDateOfBirth("2000-06-15", "2026-06-15"), 26);
  assert.equal(ageFromDateOfBirth("2027-01-01", "2026-06-15"), null);
  assert.equal(ageFromDateOfBirth("2000-02-30", "2026-06-15"), null);
});

test("BMI is calculated from profile measurements and adult ranges are not applied to minors", () => {
  assert.deepEqual(bodyMassIndex(70, 170, 30), {
    value: 24.2,
    category: "Within adult reference range"
  });
  assert.deepEqual(bodyMassIndex(53.44, 170, 30), {
    value: 18.5,
    category: "Below adult reference range"
  });
  assert.deepEqual(bodyMassIndex(70, 170, 17), { value: 24.2, category: null });
  assert.deepEqual(bodyMassIndex(70, 0, 30), { value: null, category: null });
});

test("weight-goal projection updates from a transparent energy deficit and rejects invalid goals", () => {
  const profile = { plan: "lose", age: 30, weight: 80, target: 70 };
  assert.deepEqual(projectWeightGoal(profile, 2200, 1980, "2026-01-01"), {
    date: "2026-12-17",
    days: 350,
    weeklyLossKg: 0.2
  });
  assert.equal(projectWeightGoal({ ...profile, age: 17 }, 2200, 1980, "2026-01-01"), null);
  assert.equal(projectWeightGoal({ ...profile, plan: "manual" }, 2200, 1980, "2026-01-01"), null);
  assert.equal(projectWeightGoal({ ...profile, target: 85 }, 2200, 1980, "2026-01-01"), null);
  assert.equal(projectWeightGoal(profile, 1900, 1980, "2026-01-01"), null);
});

test("product barcode extraction accepts verified GTINs and GS1 digital-link QR content", () => {
  assert.equal(isValidGtin("4006381333931"), true);
  assert.equal(isValidGtin("4006381333932"), false);
  assert.equal(extractProductGtin("036000291452"), "036000291452");
  assert.equal(extractProductGtin("https://id.gs1.org/01/09506000134352?17=250101"), "09506000134352");
  assert.equal(extractProductGtin("not a product identifier"), null);
});

test("nutrient analysis tracks data completeness and preserves explicit zero values", () => {
  const values = analyzeNutrients([
    { protein: 3, iron: null },
    { protein: 2, iron: 0 }
  ]);
  assert.deepEqual(
    (({ total, knownCount, entryCount }) => ({ total, knownCount, entryCount }))(values.find(value => value.key === "protein")),
    { total: 5, knownCount: 2, entryCount: 2 }
  );
  assert.deepEqual(
    (({ total, knownCount, entryCount }) => ({ total, knownCount, entryCount }))(values.find(value => value.key === "iron")),
    { total: 0, knownCount: 1, entryCount: 2 }
  );
  assert.equal(values.find(value => value.key === "calcium").total, null);
});

test("ideal food profiles fill only missing values and never turn unavailable data into zero", () => {
  const result = applyIdealFoodFallback({
    calories: 210, protein: null, sodium: 0, iron: "", vitaminD: Number.NaN
  }, {
    nutrients: { calories: 100, protein: 7, sodium: 50, iron: 2, vitaminD: 0, potassium: null }
  });
  assert.equal(result.calories, 210);
  assert.equal(result.protein, 7);
  assert.equal(result.sodium, 0);
  assert.equal(result.iron, 2);
  assert.ok(Number.isNaN(result.vitaminD));
  assert.equal(result.potassium, undefined);
  assert.deepEqual(result.inheritedNutrients, ["protein", "iron"]);
});

test("ideal food groups have official USDA record links and omit assumed-zero tuna values", () => {
  const groups = globalThis.ClaifeFoodGroups;
  assert.equal(groups.length, 116);
  assert.equal(new Set(groups.map(group => group.id)).size, groups.length);
  assert.ok(groups.every(group =>
    Number.isInteger(group.sourceFdcId) &&
    group.source.startsWith(`https://fdc.nal.usda.gov/food-details/${group.sourceFdcId}/`) &&
    group.sourceName && group.sourceDataset.includes("USDA FoodData Central") &&
    Object.values(group.nutrients).every(value => Number.isFinite(value) && value >= 0)
  ));
  const tuna = groups.find(group => group.id === "canned-tuna");
  assert.equal(tuna.nutrients.carbs, undefined);
  assert.equal(tuna.nutrients.fiber, undefined);
  const additions = groups.filter(group => [
    "cocoa-puffed-cereal", "chocolate-crisp-cereal", "corn-flakes", "honey-ring-cereal",
    "cozonac", "kurtoskalacs", "plain-crepe", "classic-lasagna"
  ].includes(group.id));
  assert.equal(additions.length, 8);
  assert.ok(additions.every(group => group.nutrients.calories > 0));
  assert.doesNotMatch(JSON.stringify(additions), /Kellogg|Conad|Eurospin|Tre Mulini/i);
});

test("editing a diary quantity rescales all known nutrients without turning missing values into zero", () => {
  const entry = {
    id: "log-1", grams: 100, calories: 210, protein: 8, carbs: 30, fat: 5,
    fiber: 4, iron: null, sodium: 0,
    ingredients: [{ foodId: "food-1", name: "Rice", grams: 60 }]
  };
  const scaled = scaleDiaryEntry(entry, 150);
  assert.deepEqual(
    { grams: scaled.grams, calories: scaled.calories, protein: scaled.protein, fiber: scaled.fiber, iron: scaled.iron, sodium: scaled.sodium },
    { grams: 150, calories: 315, protein: 12, fiber: 6, iron: null, sodium: 0 }
  );
  assert.equal(scaled.id, entry.id);
  assert.equal(scaled.ingredients[0].grams, 90);
  assert.equal(entry.grams, 100);
  assert.equal(entry.ingredients[0].grams, 60);
  assert.throws(() => scaleDiaryEntry(entry, 0), RangeError);
});

test("trans status and hormone therapy never infer chromosome data from an F or M selection", () => {
  assert.equal(explicitChromosomes({
    biologicalSelection: "F", isTrans: true, isOnHormones: false, chromosomes: "XY"
  }), "");
  assert.equal(explicitChromosomes({
    biologicalSelection: "M", isTrans: true, isOnHormones: true, chromosomes: "XX"
  }), "");
  assert.equal(explicitChromosomes({
    biologicalSelection: "N", intersexProfileType: "condition", chromosomes: "XX"
  }), "");
  assert.equal(explicitChromosomes({
    biologicalSelection: "N", intersexProfileType: "chromosomes", chromosomes: "XY"
  }), "XY");
});

test("barcode nutrition maps macronutrients and converts labelled mineral units without guessing", () => {
  const mapped = openFoodFactsNutrients({
    proteins_100g: 12, proteins_unit: "g",
    carbohydrates_100g: 25, carbohydrates_unit: "g",
    sodium_100g: 0.4, sodium_unit: "g",
    "vitamin-b12_100g": 2, "vitamin-b12_unit": "µg",
    iron_100g: 3
  });
  assert.equal(mapped.protein, 12);
  assert.equal(mapped.carbs, 25);
  assert.equal(mapped.sodium, 400);
  assert.equal(mapped.vitaminB12, 2);
  assert.equal(mapped.iron, null);
  assert.throws(() => openFoodFactsNutrients(null), TypeError);
  assert.equal(openFoodFactsEnergy({ "energy-kcal_100g": 250 }), 250);
  assert.equal(openFoodFactsEnergy({ energy_100g: 4184, energy_unit: "kJ" }), 1000);
  assert.equal(openFoodFactsEnergy({ energy_100g: 250, energy_unit: "kcal" }), 250);
  assert.equal(openFoodFactsEnergy({ energy_100g: 250 }), null);
});

test("barcode serving weights are accepted only when the product reports grams", () => {
  assert.equal(openFoodFactsServingGrams({ serving_quantity: 30, serving_quantity_unit: "g" }), 30);
  assert.equal(openFoodFactsServingGrams({ serving_quantity: "2,5", serving_quantity_unit: "g" }), 2.5);
  assert.equal(openFoodFactsServingGrams({ serving_size: "1 slice (35 g)" }), 35);
  assert.equal(openFoodFactsServingGrams({ serving_quantity: 30, serving_quantity_unit: "ml" }), null);
  assert.equal(openFoodFactsServingGrams({ serving_size: "1 serving" }), null);
  assert.equal(openFoodFactsServingGrams({ serving_quantity: -30, serving_quantity_unit: "g" }), null);
  assert.throws(() => openFoodFactsServingGrams(null), TypeError);
});

test("produce portion defaults match the corresponding USDA ideal profile", () => {
  const groups = globalThis.ClaifeFoodGroups;
  const apple = groups.find(group => group.id === "apple");
  assert.equal(apple.portionSource, "USDA FoodData Central SR Legacy food_portion.csv (2018-04 archive)");
  assert.deepEqual(apple.portionSizes, [
    { label: "Small apple", grams: 129 },
    { label: "Medium apple", grams: 169 },
    { label: "Large apple", grams: 215 }
  ]);
  assert.ok(groups.find(group => group.id === "onion").portionSizes.length > 0);
  assert.equal(groups.find(group => group.id === "walnuts").portionSizes, undefined);
  for (const group of groups.filter(item => item.portionSizes)) {
    assert.ok(group.portionSizes.length > 0);
    assert.ok(group.portionSizes.every(portion =>
      typeof portion.label === "string" && Number.isFinite(portion.grams) && portion.grams > 0
    ));
  }
});

test("additional nutrients map from labelled product data and have official plain-language references", () => {
  const mapped = openFoodFactsNutrients({
    salt_100g: 0.8, salt_unit: "g",
    "vitamin-b1_100g": 0.2, "vitamin-b1_unit": "mg",
    "vitamin-k_100g": 12, "vitamin-k_unit": "µg",
    copper_100g: 0.3, copper_unit: "mg",
    "omega-3-fat_100g": 1.2, "omega-3-fat_unit": "g",
    "alpha-linolenic-acid_100g": 0.7, "alpha-linolenic-acid_unit": "g",
    "eicosapentaenoic-acid_100g": 0.2, "eicosapentaenoic-acid_unit": "g",
    "docosahexaenoic-acid_100g": 0.15, "docosahexaenoic-acid_unit": "g",
    "docosapentaenoic-acid_100g": 0.1, "docosapentaenoic-acid_unit": "g",
    "omega-6-fat_100g": 2, "omega-6-fat_unit": "g"
  });
  assert.equal(mapped.salt, 0.8);
  assert.equal(mapped.vitaminB1, 0.2);
  assert.equal(mapped.vitaminK, 12);
  assert.equal(mapped.copper, 0.3);
  assert.equal(mapped.omega3, 1.2);
  assert.equal(mapped.ala, 0.7);
  assert.equal(mapped.epa, 0.2);
  assert.equal(mapped.dha, 0.15);
  assert.equal(mapped.dpa, 0.1);
  assert.equal(mapped.omega6, 2);
  assert.ok(NUTRIENTS.every(nutrient => nutrient.info && new URL(nutrient.source).hostname.endsWith(".gov")));
});

test("walking calorie estimate is net of resting energy and validates input", () => {
  const net = walkingCalories(70, 5, 60, 0);
  assert.ok(net > 0);
  const gross = (3.5 + 0.1 * (5000 / 60)) * 70 / 200 * 60;
  assert.ok(net < gross);
  assert.throws(() => walkingCalories(0, 5, 60, 0), RangeError);
  assert.throws(() => walkingCalories(70, 5, 60, -1), RangeError);
});

test("walk session defaults duration and uses a small editable urban slope", () => {
  assert.deepEqual(walkingSessionEstimate(2, "", 0.5), {
    durationMinutes: 24,
    durationEstimated: true,
    slopePercent: 0.5,
    elevationGainMeters: 10
  });
  assert.deepEqual(walkingSessionEstimate(2, 30, 0), {
    durationMinutes: 30,
    durationEstimated: false,
    slopePercent: 0,
    elevationGainMeters: 0
  });
  assert.throws(() => walkingSessionEstimate(0, "", 0.5), RangeError);
  assert.throws(() => walkingSessionEstimate(2, 30, -1), RangeError);
});

test("activity summary reports only recorded walks without classifying the person", () => {
  const empty = walkingActivitySummary([], "2026-03-10");
  assert.equal(empty.minutes, 0);
  assert.match(empty.label, /No walks logged/);
  const logged = walkingActivitySummary([{ date: "2026-03-10", duration: 30 }], "2026-03-10");
  assert.equal(logged.minutes, 30);
  assert.match(logged.label, /walk session.*logged/);
});

test("blood-test range status requires complete, ordered lab reference values", () => {
  assert.equal(labRangeStatus(0, 0, 0), true);
  assert.equal(labRangeStatus(5, 1, 4), false);
  assert.equal(labRangeStatus(5, null, 8), null);
  assert.equal(labRangeStatus(5, "", 8), null);
  assert.equal(labRangeStatus(5, 9, 8), null);
});

test("nutrition review separates dietary discussion topics, logged coverage, and entered lab ranges", () => {
  const review = nutritionLabReview(
    { age: 34, dietaryPattern: "vegan", bloodGroup: "O+", isOnHormones: true },
    [
      { date: "2026-03-31", iron: 2, vitaminB12: null },
      { date: "2026-03-02", iron: null, vitaminB12: null },
      { date: "2026-03-01", iron: 100, vitaminB12: 100 },
      { date: "2026-04-01", iron: 100, vitaminB12: 100 }
    ],
    [
      { name: "Ferritin", value: 10, unit: "ng/mL", min: 15, max: 150, datetime: "2026-03-20T08:00" },
      { name: "B12", value: 500, unit: "pg/mL", min: 200, max: 900, datetime: "2026-03-20T08:00" },
      { name: "Unknown range", value: 5, unit: "mg/L", min: null, max: 10, datetime: "2026-03-20T08:00" }
    ],
    "2026-03-31"
  );
  assert.equal(review.fromDate, "2026-03-02");
  assert.equal(review.foodRecordCount, 2);
  assert.equal(review.loggedDays, 2);
  assert.deepEqual(review.nutrientCoverage.map(item => [item.key, item.knownCount, item.entryCount]), [
    ["vitaminB12", 0, 2], ["iron", 1, 2]
  ]);
  assert.equal(review.nutrientCoverage[0].total, null);
  assert.equal(review.nutrientCoverage[1].total, 2);
  assert.deepEqual(review.topics.map(item => item.key), ["vitaminB12", "iron"]);
  assert.equal(review.outOfRangeResults.length, 1);
  assert.equal(review.outOfRangeResults[0].name, "Ferritin");
  assert.match(review.topics[0].source, /^https:\/\/ods\.od\.nih\.gov\//);
});

test("nutrition review does not apply its adult discussion rules to minors or infer from blood group", () => {
  const review = nutritionLabReview(
    { age: 17, dietaryPattern: "vegan", bloodGroup: "O+" },
    [],
    [],
    "2026-03-31"
  );
  assert.equal(review.adult, false);
  assert.deepEqual(review.topics, []);
  assert.throws(() => nutritionLabReview({}, [], [], "invalid"), RangeError);
});

test("weight history replaces a date instead of keeping duplicate entries", () => {
  const history = [
    { date: "2026-03-02", weight: 71 },
    { date: "2026-03-01", weight: 72 }
  ];
  assert.deepEqual(upsertWeightEntry(history, "2026-03-01", 71.5), [
    { date: "2026-03-02", weight: 71 },
    { date: "2026-03-01", weight: 71.5 }
  ]);
  assert.deepEqual(history[1], { date: "2026-03-01", weight: 72 });
  assert.throws(() => upsertWeightEntry(history, "invalid", 70), RangeError);
});

test("cycle statistics use recorded starts and completed start/end dates only", () => {
  const entries = [
    { date: "2026-01-01", periodStarted: true },
    { date: "2026-01-05", periodEnded: true },
    { date: "2026-01-29", periodStarted: true },
    { date: "2026-02-02", periodEnded: true },
    { date: "2026-03-01", periodStarted: true }
  ];

  assert.deepEqual(cycleStatistics(entries, "2026-01-30"), {
    startsRecorded: 2,
    cycleIntervalsRecorded: 1,
    lastCycleDays: 28,
    medianCycleDays: 28,
    shortestRecentCycleDays: 28,
    longestRecentCycleDays: 28,
    currentCycleDay: 2,
    completedBleedingDays: 5,
    medianBleedingDays: 5
  });
});

test("cycle statistics reject invalid dates and do not count future entries", () => {
  const entries = [
    { date: "2026-02-30", periodStarted: true },
    { date: "2026-01-01", periodStarted: true },
    { date: "2026-02-01", periodStarted: true }
  ];
  assert.equal(cycleStatistics(entries, "2026-01-31").startsRecorded, 1);
  assert.equal(cycleStatistics(entries, "2026-01-31").lastCycleDays, null);
  assert.equal(isValidDateKey("2024-02-29"), true);
  assert.equal(isValidDateKey("2026-02-30"), false);
});

test("cycle median uses recent recorded intervals and ignores duplicate start dates", () => {
  const entries = [
    { date: "2026-01-01", periodStarted: true },
    { date: "2026-01-29", periodStarted: true },
    { date: "2026-01-29", periodStarted: true },
    { date: "2026-02-26", periodStarted: true }
  ];
  const result = cycleStatistics(entries, "2026-03-01");
  assert.equal(result.startsRecorded, 3);
  assert.equal(result.cycleIntervalsRecorded, 2);
  assert.equal(result.medianCycleDays, 28);
  assert.equal(result.currentCycleDay, 4);
});

test("period estimates require three recent recorded starts and expose their variability", () => {
  const entries = [
    { date: "2026-01-01", periodStarted: true },
    { date: "2026-01-29", periodStarted: true },
    { date: "2026-02-26", periodStarted: true },
    { date: "2026-03-26", periodStarted: true }
  ];
  assert.deepEqual(menstruationPrediction(entries.slice(0, 2), "2026-02-01"), {
    status: "insufficient", intervalsRecorded: 1
  });
  assert.deepEqual(menstruationPrediction(entries, "2026-03-01"), {
    status: "estimate", intervalsRecorded: 2, lastStart: "2026-02-26",
    earliest: "2026-03-26", expected: "2026-03-26", latest: "2026-03-26"
  });
  assert.equal(menstruationPrediction(entries, "2026-04-30").status, "window-passed");
  assert.equal(menstruationPrediction(entries, "2026-07-01").status, "stale");
});

test("full backup contains unfiltered history and independent copies of every data collection", () => {
  const state = {
    selectedDate: "2026-01-01",
    profile: { name: "Rae", hormoneRegimen: "Example" },
    foods: [{ id: "food-1" }],
    idealFoodGroups: [{ id: "custom-1", label: "Custom potato", category: "vegetables", subcategory: "base-roots", nutrients: { calories: 80 } }],
    diary: [{ date: "2019-01-01" }],
    walks: [{ date: "2019-01-02" }],
    weights: [{ date: "2019-01-03" }],
    meds: [{ id: "med-1" }],
    intakes: [{ date: "2019-01-04" }],
    bloodTests: [{ datetime: "2019-01-05T12:00" }],
    cycleEntries: [{ date: "2019-01-06" }],
    recipes: [{ id: "recipe-1" }],
    shopping: [{ id: "shopping-1" }],
    note: "Keep"
  };
  const backup = fullBackup(state, "2026-01-01T00:00:00.000Z");
  assert.equal(backup.version, 5);
  assert.equal(backup.exportedAt, "2026-01-01T00:00:00.000Z");
  assert.equal(backup.selectedDate, "2026-01-01");
  assert.equal(backup.diary[0].date, "2019-01-01");
  assert.equal(backup.cycleEntries[0].date, "2019-01-06");
  assert.deepEqual(backup.walks, state.walks);
  assert.deepEqual(backup.weights, state.weights);
  assert.deepEqual(backup.medications, state.meds);
  assert.deepEqual(backup.intakes, state.intakes);
  assert.deepEqual(backup.bloodTests, state.bloodTests);
  assert.deepEqual(backup.recipes, state.recipes);
  assert.deepEqual(backup.shopping, state.shopping);
  assert.deepEqual(backup.foods, state.foods);
  assert.deepEqual(backup.idealFoodGroups, state.idealFoodGroups);
  assert.equal(backup.note, state.note);
  assert.deepEqual(backup.clinicalProfile.hormoneRegimenList, "Example");
  backup.foods[0].id = "changed";
  assert.equal(state.foods[0].id, "food-1");
  backup.idealFoodGroups[0].nutrients.calories = 0;
  assert.equal(state.idealFoodGroups[0].nutrients.calories, 80);
});

test("medical report includes recorded nutrition, provenance fields and dated records without turning unknown into zero", () => {
  const state = {
    profile: { name: "Rae", age: 32, weight: 70, biologicalSelection: "F", isTrans: true, isOnHormones: true, dietaryPattern: "vegan", bloodGroup: "O+", allergies: ["Peanuts"] },
    diary: [
      { date: "2026-03-01", meal: "Lunch", name: "Recipe", grams: 180, calories: 300, protein: 20, carbs: 30, fat: 10, fiber: 5 },
      { date: "2026-02-28", meal: "Breakfast", name: "Old food", grams: 50, calories: 100 }
    ],
    walks: [{ date: "2026-03-01", distance: 2, duration: 30, durationEstimated: true, slope: 0.5, elevation: 10, calories: 120 }],
    weights: [{ date: "2026-03-01", weight: 69.5 }],
    meds: [{ id: "med-1", name: "Supplement", dosage: "1 tablet", frequency: "Daily" }],
    intakes: [{ date: "2026-03-01", id: "med-1", taken: true }],
    bloodTests: [{ datetime: "2026-03-01T10:30", name: "Ferritin", value: 30, unit: "ng/mL", min: 15, max: 150 }],
    cycleEntries: [{ date: "2026-03-01", flowLevel: "light", periodStarted: true }],
    note: "Discuss result with clinician"
  };
  const report = buildMedicalReport(state, "2026-03-01", "2026-03-07", {
    goalMode: "maintain", goal: 2100, bmr: 1400, tdee: 2100, formula: "Mifflin–St Jeor",
    referenceProfile: "Female Mifflin coefficient", monthsOnHormones: 12,
    bmi: { value: 24.2, category: "Within adult reference range" },
    projection: { date: "2026-03-20" }
  }, "2026-03-07T12:00:00.000Z");
  assert.equal(report.fromDate, "2026-03-01");
  assert.equal(report.generatedAt, "2026-03-07T12:00:00.000Z");
  assert.match(report.sections[0].lines.join("\n"), /Hormone therapy: yes/);
  assert.match(report.sections[0].lines.join("\n"), /Diet pattern: vegan · Blood group: O\+ · Allergies \(self-reported\): Peanuts/);
  assert.match(report.sections[0].lines.join("\n"), /BMI 24\.2 · Within adult reference range/);
  assert.match(report.sections[0].lines.join("\n"), /Estimated target date: 2026-03-20/);
  assert.match(report.sections.find(section => section.title === "Walking and activity").lines.join("\n"), /Slope: 0\.5 % · Elevation: 10 m/);
  assert.match(report.sections.find(section => section.title === "Walking and activity").lines.join("\n"), /Duration: 30 min \(estimated\)/);
  const diaryLines = report.sections.find(section => section.title === "Food diary").lines.join("\n");
  assert.match(diaryLines, /Known nutrition totals: Energy 300 kcal/);
  assert.match(diaryLines, /Recipe/);
  assert.doesNotMatch(diaryLines, /not reported/i);
  assert.doesNotMatch(diaryLines, /Old food/);
  assert.match(report.sections.find(section => section.title === "Blood tests").lines.join("\n"), /Ferritin/);
  assert.match(report.sections.find(section => section.title === "Medication and supplements").lines.join("\n"), /Taken/);
  assert.match(report.sections.find(section => section.title === "Personal note").lines[0], /Discuss result/);
  assert.throws(() => buildMedicalReport(state, "2026-03-08", "2026-03-07", {}), RangeError);
});

test("medical report omits descriptors for values that were not recorded", () => {
  const report = buildMedicalReport({
    profile: {},
    diary: [{ date: "2026-03-01", name: "Water", grams: 100 }],
    walks: [{ date: "2026-03-01" }]
  }, "2026-03-01", "2026-03-07", {});
  const lines = report.sections.flatMap(section => section.lines).join("\n");
  assert.match(lines, /Water/);
  assert.doesNotMatch(lines, /\b(?:not reported|not recorded|not calculated|not specified|not entered|unavailable)\b/i);
});
