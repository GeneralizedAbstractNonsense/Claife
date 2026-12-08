(() => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const NUTRIENTS = Object.freeze([
    { key: "calories", label: "Energy", unit: "kcal", group: "energy", info: "Calories estimate the energy food provides to the body.", source: "https://www.fda.gov/food/nutrition-facts-label/whats-nutrition-facts-label" },
    { key: "protein", label: "Protein", unit: "g", group: "macro", info: "Protein supplies amino acids the body uses to build and repair tissues and make many working molecules.", source: "https://medlineplus.gov/proteins.html" },
    { key: "carbs", label: "Carbohydrate", unit: "g", group: "macro", info: "Carbohydrates are a major source of energy; the body breaks many of them down into glucose.", source: "https://medlineplus.gov/carbohydrates.html" },
    { key: "fat", label: "Total fat", unit: "g", group: "macro", info: "Dietary fat provides energy, helps absorb some vitamins, and supplies essential fatty acids.", source: "https://medlineplus.gov/dietaryfats.html" },
    { key: "fiber", label: "Fibre", unit: "g", group: "macro", info: "Fibre is the part of plant foods the body does not fully digest; it supports bowel function and can help with fullness.", source: "https://medlineplus.gov/ency/article/002470.htm" },
    { key: "saturatedFat", label: "Saturated fat", unit: "g", group: "other", info: "Saturated fat is one type of dietary fat. Food labels report it separately because the kind of fat matters as well as the total amount.", source: "https://medlineplus.gov/dietaryfats.html" },
    { key: "sugars", label: "Sugars", unit: "g", group: "other", info: "Sugars are carbohydrates. Nutrition labels may include naturally occurring and added sugars; this field records the value supplied by the food source.", source: "https://www.fda.gov/food/nutrition-facts-label/added-sugars-nutrition-facts-label" },
    { key: "salt", label: "Salt", unit: "g", group: "other", info: "Salt is sodium chloride. It is related to, but not the same measurement as, sodium; do not add or compare the two as if their units were identical.", source: "https://ods.od.nih.gov/factsheets/Sodium-HealthProfessional/" },
    { key: "sodium", label: "Sodium", unit: "mg", group: "other", info: "Sodium is a mineral in salt and many foods. The body needs it for fluid balance and nerve and muscle function.", source: "https://ods.od.nih.gov/factsheets/Sodium-HealthProfessional/" },
    { key: "potassium", label: "Potassium", unit: "mg", group: "mineral", info: "Potassium helps nerves and muscles work and helps maintain fluid balance in cells.", source: "https://ods.od.nih.gov/factsheets/Potassium-HealthProfessional/" },
    { key: "calcium", label: "Calcium", unit: "mg", group: "mineral", info: "Calcium builds and maintains bones and teeth and is also needed for muscle movement and nerve messages.", source: "https://ods.od.nih.gov/factsheets/Calcium-HealthProfessional/" },
    { key: "iron", label: "Iron", unit: "mg", group: "mineral", info: "Iron helps the body make haemoglobin, which carries oxygen in red blood cells.", source: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/" },
    { key: "magnesium", label: "Magnesium", unit: "mg", group: "mineral", info: "Magnesium supports normal muscle and nerve function and is used in many processes that make energy and build proteins.", source: "https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/" },
    { key: "zinc", label: "Zinc", unit: "mg", group: "mineral", info: "Zinc supports immune function, wound healing, and the making of DNA and proteins.", source: "https://ods.od.nih.gov/factsheets/Zinc-HealthProfessional/" },
    { key: "iodine", label: "Iodine", unit: "µg", group: "mineral", info: "The body uses iodine to make thyroid hormones, which help regulate growth and how the body uses energy.", source: "https://ods.od.nih.gov/factsheets/Iodine-HealthProfessional/" },
    { key: "selenium", label: "Selenium", unit: "µg", group: "mineral", info: "Selenium is needed for thyroid hormone metabolism and helps protect cells as part of antioxidant enzymes.", source: "https://ods.od.nih.gov/factsheets/Selenium-HealthProfessional/" },
    { key: "copper", label: "Copper", unit: "mg", group: "mineral", info: "Copper helps the body make energy, connective tissue, and blood vessels, and supports the nervous and immune systems.", source: "https://ods.od.nih.gov/factsheets/Copper-HealthProfessional/" },
    { key: "vitaminA", label: "Vitamin A", unit: "µg", group: "vitamin", info: "Vitamin A supports vision, the immune system, and normal growth and development.", source: "https://ods.od.nih.gov/factsheets/VitaminA-HealthProfessional/" },
    { key: "vitaminC", label: "Vitamin C", unit: "mg", group: "vitamin", info: "Vitamin C helps make collagen, supports wound healing, and helps the body absorb iron from plant foods.", source: "https://ods.od.nih.gov/factsheets/VitaminC-HealthProfessional/" },
    { key: "vitaminD", label: "Vitamin D", unit: "µg", group: "vitamin", info: "Vitamin D helps the body absorb calcium and supports bones, muscles, nerves, and immune function.", source: "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/" },
    { key: "vitaminE", label: "Vitamin E", unit: "mg", group: "vitamin", info: "Vitamin E acts as an antioxidant, helping protect cells from damage.", source: "https://ods.od.nih.gov/factsheets/VitaminE-HealthProfessional/" },
    { key: "vitaminK", label: "Vitamin K", unit: "µg", group: "vitamin", info: "Vitamin K is needed to make proteins involved in blood clotting and bone health.", source: "https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/" },
    { key: "vitaminB1", label: "Vitamin B1 (thiamin)", unit: "mg", group: "vitamin", info: "Thiamin helps turn food into energy and supports normal growth and the function of cells.", source: "https://ods.od.nih.gov/factsheets/Thiamin-HealthProfessional/" },
    { key: "vitaminB2", label: "Vitamin B2 (riboflavin)", unit: "mg", group: "vitamin", info: "Riboflavin helps the body use food for energy and supports normal cell function and growth.", source: "https://ods.od.nih.gov/factsheets/Riboflavin-HealthProfessional/" },
    { key: "vitaminB3", label: "Vitamin B3 (niacin)", unit: "mg", group: "vitamin", info: "Niacin helps the body turn food into energy and supports normal cell function.", source: "https://ods.od.nih.gov/factsheets/Niacin-HealthProfessional/" },
    { key: "vitaminB6", label: "Vitamin B6", unit: "mg", group: "vitamin", info: "Vitamin B6 is involved in many enzyme reactions, including protein metabolism, and supports immune and nervous-system function.", source: "https://ods.od.nih.gov/factsheets/VitaminB6-HealthProfessional/" },
    { key: "folate", label: "Folate (vitamin B9)", unit: "µg", group: "vitamin", info: "Folate is needed to make DNA and for cell division. It is especially important during periods of rapid growth.", source: "https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/" },
    { key: "vitaminB12", label: "Vitamin B12", unit: "µg", group: "vitamin", info: "Vitamin B12 helps keep blood and nerve cells healthy and helps make DNA.", source: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/" },
    { key: "omega3", label: "Omega-3", unit: "g", group: "other", info: "Omega-3 is a family of fats. The body uses them in cell membranes; ALA is essential, while EPA and DHA occur in foods such as fish and seafood.", source: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/" },
    { key: "ala", label: "ALA (omega-3)", unit: "g", group: "other", info: "Alpha-linolenic acid (ALA) is an essential plant-based omega-3 fat. The body can convert only small amounts of it to EPA and DHA.", source: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/" },
    { key: "epa", label: "EPA (omega-3)", unit: "g", group: "other", info: "Eicosapentaenoic acid (EPA) is a long-chain omega-3 fat found mainly in seafood and is used in cell membranes and signalling molecules.", source: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/" },
    { key: "dha", label: "DHA (omega-3)", unit: "g", group: "other", info: "Docosahexaenoic acid (DHA) is a long-chain omega-3 fat and an important component of cell membranes, especially in the brain and retina.", source: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/" },
    { key: "dpa", label: "DPA (omega-3)", unit: "g", group: "other", info: "Docosapentaenoic acid (DPA) is a long-chain omega-3 fatty acid. It is part of the omega-3 family; its amount is not a measure of overall diet quality.", source: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/" },
    { key: "omega6", label: "Omega-6", unit: "g", group: "other", info: "Omega-6 is a family of fats. Linoleic acid is essential, and the body uses omega-6 fats in cell membranes and other normal processes.", source: "https://medlineplus.gov/dietaryfats.html" }
  ]);
  const MICRONUTRIENTS = Object.freeze(NUTRIENTS.filter(item => ["mineral", "vitamin"].includes(item.group)));
  const OPEN_FOOD_FACTS_KEYS = Object.freeze({
    protein: "proteins", carbs: "carbohydrates", fat: "fat", fiber: "fiber",
    saturatedFat: "saturated-fat", sugars: "sugars", salt: "salt", sodium: "sodium",
    potassium: "potassium", calcium: "calcium", iron: "iron", magnesium: "magnesium",
    zinc: "zinc", iodine: "iodine", selenium: "selenium", vitaminA: "vitamin-a",
    vitaminC: "vitamin-c", vitaminD: "vitamin-d", vitaminE: "vitamin-e",
    vitaminK: "vitamin-k", vitaminB1: "vitamin-b1", vitaminB2: "vitamin-b2",
    vitaminB3: "vitamin-b3", vitaminB6: "vitamin-b6", vitaminB12: "vitamin-b12", folate: "folates",
    copper: "copper", omega3: "omega-3-fat", ala: "alpha-linolenic-acid",
    epa: "eicosapentaenoic-acid", dha: "docosahexaenoic-acid",
    dpa: "docosapentaenoic-acid", omega6: "omega-6-fat"
  });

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

  function ageFromDateOfBirth(dateOfBirth, asOfDate) {
    if (!isValidDateKey(dateOfBirth) || !isValidDateKey(asOfDate)) return null;
    if (dateOfBirth > asOfDate) return null;
    const [birthYear, birthMonth, birthDay] = dateOfBirth.split("-").map(Number);
    const [year, month, day] = asOfDate.split("-").map(Number);
    return year - birthYear - (month < birthMonth || (month === birthMonth && day < birthDay) ? 1 : 0);
  }

  function bodyMassIndex(weightKg, heightCm, age) {
    const weight = Number(weightKg), height = Number(heightCm);
    if (!Number.isFinite(weight) || weight <= 0 || !Number.isFinite(height) || height <= 0) {
      return { value: null, category: null };
    }
    const rawValue = weight / ((height / 100) ** 2);
    const value = Math.round(rawValue * 10) / 10;
    const adult = Number.isFinite(Number(age)) && Number(age) >= 18;
    const category = !adult ? null
      : rawValue < 18.5 ? "Below adult reference range"
        : rawValue < 25 ? "Within adult reference range"
          : rawValue < 30 ? "Above adult reference range"
            : "Higher adult screening range";
    return { value, category };
  }

  function isValidGtin(value) {
    if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(String(value))) return false;
    const digits = String(value).split("").map(Number);
    const checkDigit = digits.pop();
    const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);
    return (10 - sum % 10) % 10 === checkDigit;
  }

  function extractProductGtin(rawValue) {
    const source = String(rawValue || "").trim();
    if (!source) return null;
    const candidates = [];
    if (/^\d+$/.test(source)) candidates.push(source);
    let decoded = source;
    try {
      decoded = decodeURIComponent(source);
    } catch {
      decoded = source;
    }
    for (const match of decoded.matchAll(/(?:^|[^0-9])01(\d{14})(?!\d)/g)) candidates.push(match[1]);
    for (const match of decoded.matchAll(/(?:^|[^0-9])(\d{8}|\d{12}|\d{13}|\d{14})(?!\d)/g)) candidates.push(match[1]);
    return candidates.find(isValidGtin) || null;
  }

  function clinicalBmrEstimate(profile) {
    const weight = Number(profile.weight), age = Number(profile.age), height = Number(profile.height);
    if (!(Number.isFinite(weight) && weight > 0 && age >= 18 && Number.isFinite(age))) {
      return { bmr: null, formula: null, reason: "Energy equations in this app are not intended for people under 18 or incomplete profiles." };
    }
    const bodyFat = Number(profile.bodyFatPercent);
    if (Number.isFinite(bodyFat) && bodyFat > 0 && bodyFat < 100) {
      return { bmr: Math.round(370 + 21.6 * weight * (1 - bodyFat / 100)), formula: "Katch–McArdle", reason: "" };
    }
    if ((profile.sex === "female" || profile.sex === "male") && Number.isFinite(height) && height > 0) {
      const offset = profile.sex === "female" ? -161 : 5;
      return {
        bmr: Math.round(10 * weight + 6.25 * height - 5 * age + offset),
        formula: "Mifflin–St Jeor",
        reason: ""
      };
    }
    return {
      bmr: null,
      formula: null,
      reason: "Select an equation coefficient only if appropriate for you; otherwise use a clinician-guided estimate."
    };
  }

  function analyzeNutrients(entries) {
    if (!Array.isArray(entries)) throw new TypeError("Nutrient records must be an array.");
    return NUTRIENTS.map(nutrient => {
      const values = entries.map(entry => {
        const value = entry[nutrient.key];
        return value === null || value === undefined || value === "" || !Number.isFinite(Number(value))
          ? null
          : Number(value);
      });
      const known = values.filter(value => value !== null);
      const total = known.reduce((sum, value) => sum + value, 0);
      return {
        ...nutrient,
        total: known.length ? total : null,
        knownCount: known.length,
        entryCount: entries.length
      };
    });
  }

  function applyIdealFoodFallback(nutrients, group) {
    if (!nutrients || typeof nutrients !== "object" || Array.isArray(nutrients)) {
      throw new TypeError("Nutrient values must be an object.");
    }
    if (!group || typeof group !== "object" || !group.nutrients || typeof group.nutrients !== "object") {
      throw new TypeError("An ideal food group with nutrient values is required.");
    }
    const result = { ...nutrients };
    const inheritedNutrients = [];
    for (const nutrient of NUTRIENTS) {
      const current = result[nutrient.key];
      const fallback = group.nutrients[nutrient.key];
      if ((current === null || current === undefined || current === "") &&
          fallback !== null && fallback !== undefined && fallback !== "" &&
          Number.isFinite(Number(fallback)) && Number(fallback) >= 0) {
        result[nutrient.key] = Number(fallback);
        inheritedNutrients.push(nutrient.key);
      }
    }
    return { ...result, inheritedNutrients };
  }

  function scaleDiaryEntry(entry, grams) {
    if (!entry || typeof entry !== "object") throw new TypeError("A diary entry is required.");
    const previousGrams = Number(entry.grams);
    const nextGrams = Number(grams);
    if (!Number.isFinite(previousGrams) || previousGrams <= 0 ||
        !Number.isFinite(nextGrams) || nextGrams <= 0) {
      throw new RangeError("Diary quantities must be positive finite numbers.");
    }
    const factor = nextGrams / previousGrams;
    return {
      ...entry,
      grams: nextGrams,
      ...(Array.isArray(entry.ingredients) ? {
        ingredients: entry.ingredients.map(ingredient => ({
          ...ingredient,
          grams: Number(ingredient.grams) * factor
        }))
      } : {}),
      ...Object.fromEntries(NUTRIENTS.map(nutrient => {
        const value = entry[nutrient.key];
        return [nutrient.key,
          value === null || value === undefined || value === "" || !Number.isFinite(Number(value))
            ? null
            : Number(value) * factor];
      }))
    };
  }

  function explicitChromosomes(profile) {
    if (profile.biologicalSelection !== "N" || profile.intersexProfileType !== "chromosomes") return "";
    return profile.chromosomes === "XX" || profile.chromosomes === "XY" ? profile.chromosomes : "";
  }

  function openFoodFactsNutrients(nutriments) {
    if (!nutriments || typeof nutriments !== "object" || Array.isArray(nutriments)) {
      throw new TypeError("Open Food Facts nutrients must be an object.");
    }
    const factors = {
      g: { g: 1, mg: 1000, "µg": 1_000_000 },
      mg: { g: 0.001, mg: 1, "µg": 1000 },
      "µg": { g: 0.000001, mg: 0.001, "µg": 1 }
    };
    return Object.fromEntries(NUTRIENTS.filter(item => item.group !== "energy").map(item => {
      const sourceKey = OPEN_FOOD_FACTS_KEYS[item.key];
      const raw = sourceKey ? nutriments[`${sourceKey}_100g`] : null;
      const value = raw === null || raw === undefined || String(raw).trim() === "" ? null : Number(raw);
      const unit = String(sourceKey ? nutriments[`${sourceKey}_unit`] || "" : "")
        .toLocaleLowerCase().replace("μ", "µ");
      const factor = factors[unit]?.[item.unit];
      return [item.key, Number.isFinite(value) && value >= 0 && factor !== undefined ? value * factor : null];
    }));
  }

  function openFoodFactsEnergy(nutriments) {
    if (!nutriments || typeof nutriments !== "object" || Array.isArray(nutriments)) {
      throw new TypeError("Open Food Facts nutrients must be an object.");
    }
    const kcal = nutriments["energy-kcal_100g"];
    if (kcal !== null && kcal !== undefined && String(kcal).trim() !== "") {
      const value = Number(kcal);
      return Number.isFinite(value) && value >= 0 ? value : null;
    }
    const energy = nutriments.energy_100g;
    if (energy === null || energy === undefined || String(energy).trim() === "") return null;
    const value = Number(energy);
    if (!Number.isFinite(value) || value < 0) return null;
    const unit = String(nutriments.energy_unit || "").toLocaleLowerCase();
    return unit === "kj" ? value / 4.184 : unit === "kcal" ? value : null;
  }

  function openFoodFactsServingGrams(product) {
    if (!product || typeof product !== "object" || Array.isArray(product)) {
      throw new TypeError("Open Food Facts product must be an object.");
    }
    const parseGrams = value => {
      const text = String(value ?? "").trim();
      const normalized = /^\d+,\d+$/.test(text) ? text.replace(",", ".") : text;
      const grams = Number(normalized);
      return Number.isFinite(grams) && grams > 0 ? grams : null;
    };
    const unit = String(product.serving_quantity_unit || "").trim().toLocaleLowerCase();
    if (unit === "g") {
      const grams = parseGrams(product.serving_quantity);
      if (grams !== null) return grams;
    }
    const size = typeof product.serving_size === "string" ? product.serving_size : "";
    const match = size.match(/(?:^|[\s(])(\d+(?:[.,]\d+)?)\s*g(?:ram(?:s)?)?(?:\b|$)/i);
    return match ? parseGrams(match[1]) : null;
  }

  function walkingCalories(weightKg, distanceKm, durationMinutes, elevationGainMeters = 0) {
    if (![weightKg, distanceKm, durationMinutes, elevationGainMeters].every(Number.isFinite) ||
        weightKg <= 0 || distanceKm <= 0 || durationMinutes <= 0 || elevationGainMeters < 0) {
      throw new RangeError("Walking estimates need positive weight, distance and duration, and non-negative elevation.");
    }
    const speed = distanceKm * 1000 / durationMinutes;
    const grade = elevationGainMeters / (distanceKm * 1000);
    const grossOxygenCost = 3.5 + 0.1 * speed + 1.8 * speed * grade;
    const netOxygenCost = Math.max(0, grossOxygenCost - 3.5);
    return Math.round(netOxygenCost * weightKg / 200 * durationMinutes);
  }

  function walkingSessionEstimate(distanceKm, durationMinutes, slopePercent = 0.5) {
    const distance = Number(distanceKm);
    const durationInput = durationMinutes == null || String(durationMinutes).trim() === ""
      ? null
      : Number(durationMinutes);
    const slopeInput = slopePercent == null || String(slopePercent).trim() === ""
      ? 0.5
      : Number(slopePercent);
    if (!Number.isFinite(distance) || distance <= 0 ||
        (durationInput !== null && (!Number.isFinite(durationInput) || durationInput <= 0)) ||
        !Number.isFinite(slopeInput) || slopeInput < 0 || slopeInput > 20) {
      throw new RangeError("Walk estimates need a positive distance and duration, and a slope from 0 to 20 percent.");
    }
    const duration = durationInput ?? distance * 12;
    const elevationGainMeters = Math.round(distance * 1000 * slopeInput / 100 * 10) / 10;
    return {
      durationMinutes: duration,
      durationEstimated: durationInput === null,
      slopePercent: slopeInput,
      elevationGainMeters
    };
  }

  function walkingActivitySummary(walks, toDate) {
    if (!Array.isArray(walks) || !isValidDateKey(toDate)) {
      throw new TypeError("Walking history and a valid reference date are required.");
    }
    const end = dateOrdinal(toDate);
    const recent = walks.filter(walk => {
      const date = dateOrdinal(walk.date);
      return date !== null && date <= end && date > end - 7 * DAY_MS &&
        Number.isFinite(Number(walk.duration)) && Number(walk.duration) > 0;
    });
    return {
      sessions: recent.length,
      daysWithLoggedWalks: new Set(recent.map(walk => walk.date)).size,
      minutes: recent.reduce((sum, walk) => sum + Number(walk.duration), 0),
      label: recent.length ? `${recent.length} walk session${recent.length === 1 ? "" : "s"} logged in 7 days` : "No walks logged in 7 days"
    };
  }

  function labRangeStatus(value, minimum, maximum) {
    const parse = input => input !== null && input !== undefined && String(input).trim() !== "" &&
      Number.isFinite(Number(input)) ? Number(input) : null;
    const result = parse(value), min = parse(minimum), max = parse(maximum);
    if (result === null || min === null || max === null || min > max) return null;
    return result >= min && result <= max;
  }

  function nutritionLabReview(profile, diaryEntries, bloodTests, asOfDate) {
    if (!profile || typeof profile !== "object" || Array.isArray(profile) ||
        !Array.isArray(diaryEntries) || !Array.isArray(bloodTests)) {
      throw new TypeError("A profile, food diary, and blood-test history are required.");
    }
    if (!isValidDateKey(asOfDate)) {
      throw new RangeError("Nutrition review needs a valid reference date.");
    }
    const asOf = dateOrdinal(asOfDate);
    const fromDate = new Date(asOf - 29 * DAY_MS).toISOString().slice(0, 10);
    const recentEntries = diaryEntries.filter(entry =>
      entry && isValidDateKey(entry.date) && entry.date >= fromDate && entry.date <= asOfDate
    );
    const nutrientStats = analyzeNutrients(recentEntries);
    const nutrientCoverage = ["vitaminB12", "iron"].map(key => {
      const nutrient = NUTRIENTS.find(item => item.key === key);
      const result = nutrientStats.find(item => item.key === key);
      return {
        key,
        label: nutrient.label,
        knownCount: result.knownCount,
        entryCount: result.entryCount,
        total: result.total,
        unit: result.unit
      };
    });
    const age = profile.dateOfBirth
      ? ageFromDateOfBirth(profile.dateOfBirth, asOfDate)
      : profile.age == null || profile.age === "" || !Number.isFinite(Number(profile.age))
        ? null
        : Number(profile.age);
    const adult = age !== null && age >= 18;
    const dietaryPattern = String(profile.dietaryPattern || "unknown");
    const topics = [];
    if (adult && ["vegan", "vegetarian"].includes(dietaryPattern)) {
      topics.push({
        key: "vitaminB12",
        label: "Vitamin B12",
        reason: "A vegan or vegetarian pattern makes reliable vitamin B12 sources important. A food diary cannot show your blood level; ask a clinician whether an assessment is appropriate.",
        source: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/"
      });
      topics.push({
        key: "iron",
        label: "Iron status",
        reason: "Plant foods provide non-heme iron, which the body absorbs differently. If you have symptoms or other risk factors, ask a clinician whether a blood count and iron-status tests such as ferritin are appropriate.",
        source: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/"
      });
    }
    if (adult && age >= 50 && !topics.some(topic => topic.key === "vitaminB12")) {
      topics.push({
        key: "vitaminB12",
        label: "Vitamin B12",
        reason: "Difficulty absorbing vitamin B12 becomes more common with age. This is a general discussion point, not a finding about your health; ask a clinician whether assessment is appropriate.",
        source: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/"
      });
    }
    const outOfRangeResults = bloodTests.filter(test => {
      const testDate = String(test?.datetime || "").slice(0, 10);
      return isValidDateKey(testDate) && testDate <= asOfDate &&
        labRangeStatus(test.value, test.min, test.max) === false;
    }).map(test => ({
      name: String(test.name || "Blood test"),
      value: test.value,
      unit: String(test.unit || ""),
      datetime: String(test.datetime || ""),
      minimum: test.min,
      maximum: test.max
    }));
    return {
      asOfDate,
      fromDate,
      foodRecordCount: recentEntries.length,
      loggedDays: new Set(recentEntries.map(entry => entry.date)).size,
      nutrientCoverage,
      topics,
      outOfRangeResults,
      age,
      adult
    };
  }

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
    if (!Number.isFinite(tdee) || tdee <= 0) {
      return { mode, calories: null, warning: "An energy estimate is not available; set a manual goal or complete the optional estimate profile." };
    }
    if (mode === "lose" && (!Number.isFinite(Number(profile.age)) || Number(profile.age) < 18)) {
      return { mode, calories: null, warning: "Weight-loss calorie targets are not estimated for people under 18." };
    }
    if (mode === "maintain") return { mode, calories: Math.round(tdee) };
    const deficit = Math.min(500, Math.round(tdee * 0.1));
    return { mode, calories: Math.round(tdee - deficit), warning: "Planning estimate only; not a medical prescription." };
  }

  function projectWeightGoal(profile, tdee, targetCalories, asOfDate, mode = profile?.plan) {
    const currentWeight = Number(profile?.weight), targetWeight = Number(profile?.target);
    const age = Number(profile?.age), maintenance = Number(tdee), intake = Number(targetCalories);
    const start = dateOrdinal(asOfDate);
    if (mode !== "lose" || !Number.isFinite(age) || age < 18 ||
        !Number.isFinite(currentWeight) || !Number.isFinite(targetWeight) || targetWeight <= 0 ||
        targetWeight >= currentWeight || !Number.isFinite(maintenance) || maintenance <= 0 ||
        !Number.isFinite(intake) || intake <= 0 || maintenance <= intake || start === null) return null;
    const dailyDeficit = maintenance - intake;
    const days = Math.ceil((currentWeight - targetWeight) * 7700 / dailyDeficit);
    const targetDate = new Date(start + days * DAY_MS);
    if (!Number.isFinite(targetDate.getTime())) return null;
    return {
      date: targetDate.toISOString().slice(0, 10),
      days,
      weeklyLossKg: Math.round(dailyDeficit * 7 / 7700 * 100) / 100
    };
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

  function menstruationPrediction(entries, asOfDate) {
    if (!Array.isArray(entries) || !isValidDateKey(asOfDate)) {
      throw new TypeError("Menstruation predictions need period records and a valid reference date.");
    }
    const asOf = dateOrdinal(asOfDate);
    const starts = [...new Set(entries
      .filter(entry => entry.periodStarted && isValidDateKey(entry.date) && entry.date <= asOfDate)
      .map(entry => entry.date))].sort();
    const intervals = starts.slice(1).map((date, index) =>
      Math.round((dateOrdinal(date) - dateOrdinal(starts[index])) / DAY_MS)
    ).filter(days => days > 0);
    if (intervals.length < 2) return { status: "insufficient", intervalsRecorded: intervals.length };

    const lastStart = starts.at(-1);
    if ((asOf - dateOrdinal(lastStart)) / DAY_MS > 90) {
      return { status: "stale", intervalsRecorded: intervals.length, lastStart };
    }
    const recent = intervals.slice(-6);
    const typicalInterval = median(recent);
    const earliestStart = dateOrdinal(lastStart) + Math.min(...recent) * DAY_MS;
    const latestStart = dateOrdinal(lastStart) + Math.max(...recent) * DAY_MS;
    if (latestStart < asOf) {
      return {
        status: "window-passed", intervalsRecorded: recent.length, lastStart,
        earliest: new Date(earliestStart).toISOString().slice(0, 10),
        expected: new Date(dateOrdinal(lastStart) + typicalInterval * DAY_MS).toISOString().slice(0, 10),
        latest: new Date(latestStart).toISOString().slice(0, 10)
      };
    }
    return {
      status: "estimate", intervalsRecorded: recent.length, lastStart,
      earliest: new Date(earliestStart).toISOString().slice(0, 10),
      expected: new Date(dateOrdinal(lastStart) + typicalInterval * DAY_MS).toISOString().slice(0, 10),
      latest: new Date(latestStart).toISOString().slice(0, 10)
    };
  }

  function fullBackup(state, exportedAt = new Date().toISOString()) {
    const copy = value => JSON.parse(JSON.stringify(value));
    return {
      format: "claife-full-backup",
      version: 5,
      exportedAt,
      selectedDate: state.selectedDate,
      profile: copy(state.profile),
      clinicalProfile: { ...copy(state.profile), hormoneRegimenList: state.profile.hormoneRegimen || "" },
      foods: copy(state.foods),
      idealFoodGroups: copy(state.idealFoodGroups || []),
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
    const number = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value))
      ? Number(value)
      : null;
    const display = (value, unit = "") => {
      const parsed = number(value);
      return parsed === null ? null : `${parsed}${unit ? ` ${unit}` : ""}`;
    };
    const field = (label, value) => value === null || value === undefined || String(value).trim() === ""
      ? null
      : `${label}: ${value}`;
    const compact = (...parts) => parts.filter(part => part !== null && part !== undefined && String(part).trim()).join(" · ");
    const timeRange = (start, end) => start || end ? `${start || "—"}–${end || "—"}` : "";
    const diary = list("diary").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date));
    const nutritionTotals = analyzeNutrients(diary);
    const allergyList = Array.isArray(profile.allergies)
      ? profile.allergies.filter(Boolean).join(", ")
      : String(profile.allergies || "");
    const allergySummary = [allergyList, profile.otherAllergies].filter(Boolean).join(", ");
    const bodyMeasurements = compact(
      field("Age", display(profile.age, "years")),
      field("Sex for estimate", profile.sex),
      field("Height", display(profile.height, "cm")),
      field("Current weight", display(profile.weight, "kg")),
      field("Target weight", display(profile.target, "kg"))
    );
    const knownTotals = nutritionTotals
      .filter(nutrient => nutrient.total !== null)
      .map(nutrient => `${nutrient.label} ${Number(nutrient.total.toFixed(2))} ${nutrient.unit}`);
    const biologicalProfile = profile.biologicalSelection
      ? compact(
          field("Biological selection", profile.biologicalSelection),
          `Trans: ${Boolean(profile.isTrans) ? "yes" : "no"}`,
          `Hormone therapy: ${Boolean(profile.isOnHormones) ? "yes" : "no"}`
        )
      : null;
    const sections = [
      {
        title: "Profile and estimates",
        lines: [
          field("Name", profile.name),
          bodyMeasurements,
          number(estimates.bmi?.value) === null ? null : `BMI ${display(estimates.bmi.value)}${estimates.bmi.category ? ` · ${estimates.bmi.category}` : ""} · screening measure only, not a diagnosis.`,
          compact(
            field("Diet pattern", profile.dietaryPattern && profile.dietaryPattern !== "unknown" ? profile.dietaryPattern : null),
            field("Blood group", profile.bloodGroup),
            allergySummary ? `Allergies (self-reported): ${allergySummary}` : null
          ),
          compact(field("Goal", estimates.goalMode || profile.plan), field("Daily target", display(estimates.goal, "kcal"))),
          estimates.projection?.date ? `Estimated target date: ${estimates.projection.date} · linear planning estimate, not a guarantee.` : null,
          compact(
            field("BMR", display(estimates.bmr, "kcal/day")),
            estimates.bmr == null || !estimates.formula ? null : `Equation: ${estimates.formula}`,
            field("TDEE", display(estimates.tdee, "kcal/day"))
          ),
          field("Equation coefficient", estimates.referenceProfile),
          biologicalProfile,
          profile.isOnHormones ? compact(
            field("Hormone type", profile.hormoneType),
            field("Regimen", profile.hormoneRegimen),
            field("Dose", profile.hormoneDosage),
            field("Hormone start", profile.hormoneStartDate),
            field("Months at target", display(estimates.monthsOnHormones))
          ) : null,
          compact(
            field("Estradiol", display(profile.estradiolPgMl, "pg/mL")),
            field("Testosterone", display(profile.testosteroneNgDl, "ng/dL")),
            field("Body fat", display(profile.bodyFatPercent, "%"))
          ),
          compact(
            field("Intersex condition", profile.customIntersexCondition || profile.intersexCondition),
            field("Chromosomes", profile.chromosomes)
          ),
          "Blood-test reference intervals are the ranges entered from the laboratory; Claife does not replace them with generic ranges."
        ].filter(Boolean)
      },
      {
        title: "Food diary",
        lines: [
          ...(knownTotals.length ? [`Known nutrition totals: ${knownTotals.join(" · ")}`] : []),
          ...diary.map(item => {
            const nutrients = NUTRIENTS.filter(nutrient => nutrient.group !== "energy")
              .map(nutrient => {
                const value = display(item[nutrient.key], nutrient.unit);
                return value ? `${nutrient.label} ${value}` : null;
              });
            return compact(
              item.date,
              item.meal,
              item.name,
              field("Amount", display(item.grams, "g")),
              field("Energy", display(item.calories, "kcal")),
              ...nutrients,
              timeRange(item.mealStartTime, item.mealEndTime) ? `Time ${timeRange(item.mealStartTime, item.mealEndTime)}` : null,
              field("Source", item.nutritionSource)
            );
          })
        ]
      },
      {
        title: "Walking and activity",
        lines: list("walks").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item => compact(
          item.date,
          field("Distance", display(item.distance, "km")),
          field("Duration", `${display(item.duration, "min") || ""}${item.durationEstimated && display(item.duration, "min") ? " (estimated)" : ""}`),
          field("Slope", display(item.slope, "%")),
          field("Elevation", display(item.elevation, "m")),
          field("Steps", display(item.steps)),
          field("Energy", display(item.calories, "kcal"))
        ))
      },
      {
        title: "Weight history",
        lines: list("weights").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item =>
          compact(item.date, field("Weight", display(item.weight, "kg")), field("Note", item.note))
        )
      },
      {
        title: "Medication and supplements",
        lines: [
          ...list("meds").map(item => compact(
            field("Plan", item.name),
            field("Dose", item.dosage),
            field("Frequency", item.frequency)
          )),
          ...list("intakes").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item =>
            compact(item.date, list("meds").find(med => med.id === item.id)?.name, item.taken ? "Taken" : "Not taken")
          )
        ]
      },
      {
        title: "Blood tests",
        lines: list("bloodTests").filter(item => inRange(String(item.datetime || "").slice(0, 10))).sort((a, b) => String(a.datetime || "").localeCompare(String(b.datetime || ""))).map(item => {
          const value = number(item.value), minimum = number(item.min), maximum = number(item.max);
          const withinRange = labRangeStatus(value, minimum, maximum);
          return compact(
            String(item.datetime || "").replace("T", " "),
            field("Test", item.name),
            field("Value", display(value, item.unit)),
            minimum === null || maximum === null ? null : `Lab range ${minimum}–${maximum}${item.unit ? ` ${item.unit}` : ""}`,
            withinRange === null ? null : withinRange ? "Within entered range" : "Outside entered range"
          );
        })
      },
      {
        title: "Period records",
        lines: list("cycleEntries").filter(item => inRange(item.date)).sort((a, b) => a.date.localeCompare(b.date)).map(item => {
          const pain = display(item.painLevel);
          return compact(
            item.date,
            field("Bleeding", item.flowLevel && item.flowLevel !== "not_recorded" ? item.flowLevel : null),
            item.periodStarted ? "Period started" : null,
            item.periodEnded ? "Period ended" : null,
            field("Pain", pain === null ? null : `${pain}/10`),
            item.symptoms ? `Symptoms: ${item.symptoms.split("|").join(", ")}` : null,
            field("Mood", item.mood),
            field("Discharge", item.discharge),
            field("Note", item.note)
          );
        })
      },
      {
        title: "Tracked micronutrients",
        lines: MICRONUTRIENTS.map(nutrient => {
          const value = nutritionTotals.find(item => item.key === nutrient.key);
          return value?.knownCount
            ? `${nutrient.label}: ${Number(value.total.toFixed(2))} ${nutrient.unit} recorded · values in ${value.knownCount}/${value.entryCount} foods`
            : null;
        }).filter(Boolean)
      },
      ...(state.note ? [{ title: "Personal note", lines: [String(state.note)] }] : [])
    ].map(section => ({ ...section, lines: section.lines.filter(Boolean) }))
      .filter(section => section.lines.length > 0);
    return { title: "Claife health report", fromDate, toDate, generatedAt, sections };
  }

  const api = Object.freeze({
    NUTRIENTS, MICRONUTRIENTS, analyzeNutrients, applyIdealFoodFallback, openFoodFactsNutrients, openFoodFactsEnergy, openFoodFactsServingGrams,
    ageFromDateOfBirth, bodyMassIndex, isValidGtin, extractProductGtin, clinicalBmrEstimate,
    walkingCalories, walkingSessionEstimate, walkingActivitySummary, projectWeightGoal,
    labRangeStatus, nutritionLabReview, dailyCalorieTarget, cycleStatistics, menstruationPrediction, fullBackup, isValidDateKey,
    upsertWeightEntry, buildMedicalReport, scaleDiaryEntry, explicitChromosomes
  });
  globalThis.ClaifeDomain = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
