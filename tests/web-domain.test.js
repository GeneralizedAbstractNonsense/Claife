const test = require("node:test");
const assert = require("node:assert/strict");
const {
  dailyCalorieTarget,
  cycleStatistics,
  fullBackup,
  isValidDateKey,
  upsertWeightEntry,
  buildMedicalReport
} = require("../web/domain.js");

test("maintenance uses TDEE while weight loss applies a bounded deficit", () => {
  assert.deepEqual(
    dailyCalorieTarget({ plan: "maintain" }, 2200, "F"),
    { mode: "maintain", calories: 2200 }
  );
  assert.deepEqual(
    dailyCalorieTarget({ plan: "lose" }, 2200, "F"),
    { mode: "lose", calories: 1870 }
  );
});

test("legacy sustainable profiles infer maintenance or loss from target weight", () => {
  assert.equal(dailyCalorieTarget({ plan: "sustainable", weight: 70, target: 70 }, 2200, "F").calories, 2200);
  assert.equal(dailyCalorieTarget({ plan: "sustainable", weight: 70, target: 60 }, 2200, "F").calories, 1870);
});

test("weight-loss deficit stays within its minimum and maximum bounds", () => {
  assert.equal(dailyCalorieTarget({ plan: "lose" }, 1300, "F").calories, 1200);
  assert.equal(dailyCalorieTarget({ plan: "lose" }, 9000, "F").calories, 8500);
});

test("manual calorie target is respected and invalid energy inputs are rejected", () => {
  assert.deepEqual(
    dailyCalorieTarget({ plan: "manual", limit: 1750 }, 2200, "M"),
    { mode: "manual", calories: 1750 }
  );
  assert.throws(() => dailyCalorieTarget({ plan: "manual", limit: 0 }, 2200, "F"), RangeError);
  assert.throws(() => dailyCalorieTarget({ plan: "maintain" }, 0, "F"), RangeError);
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

test("full backup contains unfiltered history and independent copies of every data collection", () => {
  const state = {
    selectedDate: "2026-01-01",
    profile: { name: "Rae", hormoneRegimen: "Example" },
    foods: [{ id: "food-1" }],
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
  assert.equal(backup.version, 3);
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
  assert.equal(backup.note, state.note);
  assert.deepEqual(backup.clinicalProfile.hormoneRegimenList, "Example");
  backup.foods[0].id = "changed";
  assert.equal(state.foods[0].id, "food-1");
});

test("medical report applies the selected range and includes clinical and dated records", () => {
  const state = {
    profile: { name: "Rae", age: 32, weight: 70, biologicalSelection: "F", isTrans: true, isOnHormones: true },
    diary: [
      { date: "2026-03-01", meal: "Lunch", name: "Recipe", grams: 180, calories: 300, protein: 20, carbs: 30, fat: 10, fiber: 5 },
      { date: "2026-02-28", meal: "Breakfast", name: "Old food", grams: 50, calories: 100 }
    ],
    walks: [{ date: "2026-03-01", distance: 2, duration: 30, calories: 120 }],
    weights: [{ date: "2026-03-01", weight: 69.5 }],
    meds: [{ id: "med-1", name: "Supplement", dosage: "1 tablet", frequency: "Daily" }],
    intakes: [{ date: "2026-03-01", id: "med-1", taken: true }],
    bloodTests: [{ datetime: "2026-03-01T10:30", name: "Ferritin", value: 30, unit: "ng/mL", min: 15, max: 150 }],
    cycleEntries: [{ date: "2026-03-01", flowLevel: "light", periodStarted: true }],
    note: "Discuss result with clinician"
  };
  const report = buildMedicalReport(state, "2026-03-01", "2026-03-07", {
    goalMode: "maintain", goal: 2100, bmr: 1400, tdee: 2100, formula: "Mifflin–St Jeor",
    referenceProfile: "F", iron: 8, monthsOnHormones: 12
  }, "2026-03-07T12:00:00.000Z");
  assert.equal(report.fromDate, "2026-03-01");
  assert.equal(report.generatedAt, "2026-03-07T12:00:00.000Z");
  assert.match(report.sections[0].lines.join("\n"), /Hormone therapy: true/);
  const diaryLines = report.sections.find(section => section.title === "Food diary").lines.join("\n");
  assert.match(diaryLines, /Period totals: 300 kcal/);
  assert.match(diaryLines, /Recipe/);
  assert.doesNotMatch(diaryLines, /Old food/);
  assert.match(report.sections.find(section => section.title === "Blood tests").lines.join("\n"), /Ferritin/);
  assert.match(report.sections.find(section => section.title === "Medication and supplements").lines.join("\n"), /Taken/);
  assert.match(report.sections.find(section => section.title === "Personal note").lines[0], /Discuss result/);
  assert.throws(() => buildMedicalReport(state, "2026-03-08", "2026-03-07", {}), RangeError);
});
