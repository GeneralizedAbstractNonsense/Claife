(() => {
  const DAY_MS = 24 * 60 * 60 * 1000;

  function dateOrdinal(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!match) return null;
    const ordinal = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const parsed = new Date(ordinal);
    return parsed.getUTCFullYear() === Number(match[1]) &&
      parsed.getUTCMonth() === Number(match[2]) - 1 &&
      parsed.getUTCDate() === Number(match[3]) ? ordinal : null;
  }
  const isValidDateKey = value => dateOrdinal(value) !== null;

  function upsertWeightEntry(entries, date, weight) {
    if (!Array.isArray(entries)) throw new TypeError("Weight history must be an array.");
    if (!isValidDateKey(date) || !Number.isFinite(weight) || weight <= 0) {
      throw new RangeError("Weight entries need a valid date and positive finite weight.");
    }
    return [...entries.filter(entry => entry.date !== date), { date, weight }];
  }

  function median(values) {
    if (!values.length) return null;
    const sorted = values.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function dailyCalorieTarget(profile, tdee, referenceProfile) {
    if (!Number.isFinite(tdee) || tdee <= 0) throw new RangeError("TDEE must be a positive finite number.");
    const currentWeight = Number(profile.weight);
    const targetWeight = Number(profile.target);
    const mode = ["maintain", "lose", "manual"].includes(profile.plan)
      ? profile.plan
      : Number.isFinite(currentWeight) && Number.isFinite(targetWeight) && targetWeight < currentWeight
        ? "lose"
        : "maintain";
    if (mode === "manual") {
      const manualTarget = Number(profile.limit);
      if (!Number.isFinite(manualTarget) || manualTarget <= 0) {
        throw new RangeError("Manual calorie target must be a positive finite number.");
      }
      return { mode, calories: Math.round(manualTarget) };
    }
    if (mode === "maintain") return { mode, calories: Math.round(tdee) };
    const floor = referenceProfile === "M" ? 1500 : 1200;
    const deficit = Math.min(500, Math.max(200, Math.round(tdee * 0.15)));
    return { mode, calories: Math.max(floor, Math.round(tdee - deficit)) };
  }

  function cycleStatistics(entries, asOfDate) {
    if (!Array.isArray(entries)) throw new TypeError("Cycle entries must be an array.");
    const asOf = dateOrdinal(asOfDate);
    if (asOf === null) throw new RangeError("Cycle statistics need a valid YYYY-MM-DD date.");
    const logged = entries.filter(entry => dateOrdinal(entry.date) !== null && dateOrdinal(entry.date) <= asOf);
    const starts = [...new Set(logged.filter(entry => entry.periodStarted).map(entry => entry.date))].sort();
    const intervals = starts.slice(1).map((date, index) =>
      Math.round((dateOrdinal(date) - dateOrdinal(starts[index])) / DAY_MS)
    ).filter(days => days > 0);

    const bleedingDurations = [];
    for (const start of logged.filter(entry => entry.periodStarted).sort((a, b) => a.date.localeCompare(b.date))) {
      const end = logged.find(entry =>
        entry.periodEnded &&
        entry.date >= start.date &&
        !logged.some(other => other.periodStarted && other.date > start.date && other.date <= entry.date)
      );
      if (end) bleedingDurations.push(Math.round((dateOrdinal(end.date) - dateOrdinal(start.date)) / DAY_MS) + 1);
    }

    const lastStart = starts.at(-1) || null;
    return {
      startsRecorded: starts.length,
      cycleIntervalsRecorded: intervals.length,
      lastCycleDays: intervals.at(-1) ?? null,
      medianCycleDays: median(intervals.slice(-6)),
      shortestRecentCycleDays: intervals.length ? Math.min(...intervals.slice(-6)) : null,
      longestRecentCycleDays: intervals.length ? Math.max(...intervals.slice(-6)) : null,
      currentCycleDay: lastStart ? Math.floor((asOf - dateOrdinal(lastStart)) / DAY_MS) + 1 : null,
      completedBleedingDays: bleedingDurations.at(-1) ?? null,
      medianBleedingDays: median(bleedingDurations.slice(-6))
    };
  }

  function fullBackup(state, exportedAt = new Date().toISOString()) {
    const copy = value => JSON.parse(JSON.stringify(value));
    return {
      format: "claife-full-backup",
      version: 3,
      exportedAt,
      selectedDate: state.selectedDate,
      profile: copy(state.profile),
      clinicalProfile: { ...copy(state.profile), hormoneRegimenList: state.profile.hormoneRegimen || "" },
      foods: copy(state.foods),
      diary: copy(state.diary),
      walks: copy(state.walks),
      weights: copy(state.weights),
      medications: copy(state.meds),
      intakes: copy(state.intakes),
      bloodTests: copy(state.bloodTests),
      cycleEntries: copy(state.cycleEntries),
      recipes: copy(state.recipes),
      shopping: copy(state.shopping),
      note: state.note
    };
  }

  function buildMedicalReport(state, fromDate, toDate, estimates, generatedAt = new Date().toISOString()) {
    if (!isValidDateKey(fromDate) || !isValidDateKey(toDate) || fromDate > toDate) {
      throw new RangeError("Medical report needs a valid, ordered date range.");
    }
    const profile = state.profile || {};
    const inRange = date => isValidDateKey(date) && date >= fromDate && date <= toDate;
    const list = key => Array.isArray(state[key]) ? state[key] : [];
    const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
    const timeRange = (start, end) => start || end ? `${start || "—"}–${end || "—"}` : "";
    const diary = list("diary").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date));
    const nutritionTotals = diary.reduce((total, item) => ({
      calories: total.calories + number(item.calories),
      protein: total.protein + number(item.protein),
      carbs: total.carbs + number(item.carbs),
      fat: total.fat + number(item.fat),
      fiber: total.fiber + number(item.fiber)
    }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
    const sections = [
      {
        title: "Profile and estimates",
        lines: [
          `Name: ${profile.name || "Not provided"}`,
          `Age: ${profile.age ?? "Not provided"} · Sex for estimate: ${profile.sex || "Not specified"} · Height: ${profile.height ?? "Not provided"} cm · Current weight: ${profile.weight ?? "Not provided"} kg · Target: ${profile.target ?? "Not provided"} kg`,
          `Goal: ${estimates.goalMode || profile.plan || "Not specified"} · Daily target: ${number(estimates.goal)} kcal`,
          `BMR: ${number(estimates.bmr)} kcal/day (${estimates.formula || "estimate"}) · TDEE: ${number(estimates.tdee)} kcal/day`,
          `Reference profile used: ${estimates.referenceProfile || "Not specified"} · Iron reference: ${number(estimates.iron)} mg/day`,
          `Biological selection: ${profile.biologicalSelection || "Not specified"} · Trans: ${Boolean(profile.isTrans)} · Hormone therapy: ${Boolean(profile.isOnHormones)}`,
          `Hormone type: ${profile.hormoneType || "Not specified"} · Regimen: ${profile.hormoneRegimen || "Not specified"} · Dose: ${profile.hormoneDosage || "Not specified"}`,
          `Hormone start: ${profile.hormoneStartDate || "Not specified"} · Months at target: ${number(estimates.monthsOnHormones)}`,
          `Estradiol: ${profile.estradiolPgMl ?? "Not entered"} pg/mL · Testosterone: ${profile.testosteroneNgDl ?? "Not entered"} ng/dL · Body fat: ${profile.bodyFatPercent ?? "Not entered"}%`,
          `Intersex condition: ${profile.customIntersexCondition || profile.intersexCondition || "Not specified"} · Chromosomes: ${profile.chromosomes || "Not specified"}`,
          `Blood-test reference intervals are the ranges entered from the laboratory; Claife does not replace them with generic ranges.`
        ]
      },
      {
        title: "Food diary",
        lines: [
          ...(diary.length ? [`Period totals: ${Math.round(nutritionTotals.calories)} kcal · Protein ${Math.round(nutritionTotals.protein)} g · Carbohydrates ${Math.round(nutritionTotals.carbs)} g · Fat ${Math.round(nutritionTotals.fat)} g · Fibre ${Math.round(nutritionTotals.fiber)} g`] : []),
          ...diary.map(item =>
          `${item.date} · ${item.meal || "Meal"} · ${item.name || "Food"} · ${number(item.grams)} g · ${Math.round(number(item.calories))} kcal · Protein ${number(item.protein)} g · Carbs ${number(item.carbs)} g · Fat ${number(item.fat)} g · Fibre ${number(item.fiber)} g${timeRange(item.mealStartTime, item.mealEndTime) ? ` · ${timeRange(item.mealStartTime, item.mealEndTime)}` : ""}`
          )
        ]
      },
      {
        title: "Walking and activity",
        lines: list("walks").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item =>
          `${item.date} · ${number(item.distance)} km · ${number(item.duration)} min · ${number(item.elevation)} m elevation · ${number(item.steps)} steps · ${Math.round(number(item.calories))} kcal`
        )
      },
      {
        title: "Weight history",
        lines: list("weights").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item =>
          `${item.date} · ${number(item.weight)} kg${item.note ? ` · ${item.note}` : ""}`
        )
      },
      {
        title: "Medication and supplements",
        lines: [
          ...list("meds").map(item => `Plan: ${item.name || "Medication"} · ${item.dosage || "Dose not specified"} · ${item.frequency || "Frequency not specified"}`),
          ...list("intakes").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item =>
            `${item.date} · ${list("meds").find(med => med.id === item.id)?.name || "Medication"} · ${item.taken ? "Taken" : "Not taken"}`
          )
        ]
      },
      {
        title: "Blood tests",
        lines: list("bloodTests").filter(item => inRange(String(item.datetime || "").slice(0, 10))).sort((a, b) => String(a.datetime || "").localeCompare(String(b.datetime || ""))).map(item => {
          const value = number(item.value), minimum = number(item.min), maximum = number(item.max);
          return `${String(item.datetime).replace("T", " ")} · ${item.name || "Test"}: ${value} ${item.unit || ""} · Lab range ${minimum}–${maximum} ${item.unit || ""} · ${value >= minimum && value <= maximum ? "Within entered range" : "Outside entered range"}`;
        })
      },
      {
        title: "Cycle records",
        lines: list("cycleEntries").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item =>
          `${item.date} · Bleeding: ${item.flowLevel || "Not recorded"} · Start: ${Boolean(item.periodStarted)} · End: ${Boolean(item.periodEnded)} · Pain: ${item.painLevel == null ? "Not recorded" : `${item.painLevel}/10`}${item.symptoms ? ` · Symptoms: ${item.symptoms.split("|").join(", ")}` : ""}${item.note ? ` · Note: ${item.note}` : ""}`
        )
      },
      ...(state.note ? [{ title: "Personal note", lines: [String(state.note)] }] : [])
    ];
    for (const section of sections) {
      if (section.lines.length === 0) section.lines.push("No records in this period.");
    }
    return { title: "Claife health report", fromDate, toDate, generatedAt, sections };
  }

  const api = Object.freeze({
    dailyCalorieTarget, cycleStatistics, fullBackup, isValidDateKey, upsertWeightEntry, buildMedicalReport
  });
  globalThis.ClaifeDomain = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
