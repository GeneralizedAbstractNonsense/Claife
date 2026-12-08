package com.claife.ui

import android.app.Application
import android.content.Intent
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import android.net.Uri
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.claife.data.*
import com.claife.domain.EnergySummary
import com.claife.domain.HealthCalculations
import com.claife.domain.ClinicalMetabolismCalculator
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.Period
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONArray
import org.json.JSONObject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.withContext
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class ClaifeViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = ClaifeDatabase.getInstance(application).claifeDao()
    val today: String = LocalDate.now().toString()
    private val selectedDateState = MutableStateFlow(today)
    val selectedDate = selectedDateState.asStateFlow()
    val foods = dao.observeFoods().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    @OptIn(ExperimentalCoroutinesApi::class)
    val logs = selectedDate.flatMapLatest(dao::observeDailyLogs)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val walks = dao.observeWalkingSince(LocalDate.now().minusDays(6).toString())
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    @OptIn(ExperimentalCoroutinesApi::class)
    val selectedDateWalks = selectedDate.flatMapLatest(dao::observeWalkingForDate)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val weights = dao.observeWeights().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val medications = dao.observeMedications().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    @OptIn(ExperimentalCoroutinesApi::class)
    val medicationIntakes = selectedDate.flatMapLatest(dao::observeMedicationIntakes)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val bloodTests = dao.observeBloodTests().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val cycleEntries = dao.observeCycleEntries().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val recipes = dao.observeRecipes().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val shoppingItems = dao.observeShoppingItems().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val latestNote = dao.observeLatestNote().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val profile = dao.observeProfile().stateIn(
        viewModelScope, SharingStarted.WhileSubscribed(5_000), null
    )
    val energySummary = combine(profile, walks) { user, recentWalks ->
        HealthCalculations.energySummary(user ?: UserProfileEntity(), recentWalks)
    }.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5_000),
        HealthCalculations.energySummary(UserProfileEntity(), emptyList())
    )

    init {
        viewModelScope.launch {
            if (dao.observeProfileOnce() == null) dao.saveProfile(UserProfileEntity())
            val savedFoods = dao.foodsForExport().map { it.name.lowercase() }.toSet()
            standardFoods.filterNot { it.name.lowercase() in savedFoods }.forEach { dao.addFood(it) }
            if (dao.observeSpoonsOnce().isEmpty()) {
                dao.addSpoon(SpecialSpoonEntity(name = "Level teaspoon", volumeMl = 5.0))
                dao.addSpoon(SpecialSpoonEntity(name = "Heaped teaspoon", volumeMl = 7.5, isHeaped = true))
                dao.addSpoon(SpecialSpoonEntity(name = "Level tablespoon", volumeMl = 15.0))
                dao.addSpoon(SpecialSpoonEntity(name = "Heaped tablespoon", volumeMl = 22.5, isHeaped = true))
                dao.addSpoon(SpecialSpoonEntity(name = "Ladle", volumeMl = 100.0))
            }
        }
    }

    private val standardFoods = listOf(
        FoodEntity(name = "Riso soffiato al cacao Ideali", caloriesPer100g = 385.0, proteinPer100g = 6.5, carbsPer100g = 80.0, fatPer100g = 4.5, fiberPer100g = 5.5, servingGrams = 45.0),
        FoodEntity(name = "Panino arabo", caloriesPer100g = 275.0, proteinPer100g = 9.0, carbsPer100g = 55.0, fatPer100g = 1.5, fiberPer100g = 2.5, servingGrams = 100.0),
        FoodEntity(name = "Panini all'olio", caloriesPer100g = 310.0, proteinPer100g = 8.0, carbsPer100g = 52.0, fatPer100g = 7.0, fiberPer100g = 2.2, servingGrams = 60.0),
        FoodEntity(name = "Spighette", caloriesPer100g = 270.0, proteinPer100g = 9.0, carbsPer100g = 54.0, fatPer100g = 1.5, fiberPer100g = 2.5, servingGrams = 50.0),
        FoodEntity(name = "Pizza bianca", caloriesPer100g = 290.0, proteinPer100g = 8.0, carbsPer100g = 47.0, fatPer100g = 8.0, fiberPer100g = 2.5, servingGrams = 100.0),
        FoodEntity(name = "Polenta cotta", caloriesPer100g = 70.0, proteinPer100g = 1.7, carbsPer100g = 15.5, fatPer100g = 0.4, fiberPer100g = 1.5, servingGrams = 200.0),
        FoodEntity(name = "Filoncino sciabo (fetta)", caloriesPer100g = 270.0, proteinPer100g = 8.5, carbsPer100g = 56.0, fatPer100g = 1.5, fiberPer100g = 2.5, servingGrams = 35.0),
        FoodEntity(name = "Baguette francese", caloriesPer100g = 275.0, proteinPer100g = 9.0, carbsPer100g = 57.0, fatPer100g = 1.5, fiberPer100g = 2.5, servingGrams = 40.0),
        FoodEntity(name = "Broccoli cotti", caloriesPer100g = 35.0, proteinPer100g = 2.4, carbsPer100g = 5.2, fatPer100g = 0.4, fiberPer100g = 3.3, servingGrams = 150.0)
    )

    private fun JSONObject.optNullableDouble(name: String, fallback: Double?): Double? {
        if (!has(name)) return fallback
        if (isNull(name)) return null
        return optDouble(name, Double.NaN).takeIf { it.isFinite() }
    }

    fun addFood(name: String, calories: Double, protein: Double, carbs: Double, fat: Double, fiber: Double, density: Double) {
        if (name.isBlank() || calories < 0 || density <= 0) return
        viewModelScope.launch {
            dao.addFood(
                FoodEntity(
                    name = name.trim(), caloriesPer100g = calories, proteinPer100g = protein,
                    carbsPer100g = carbs, fatPer100g = fat, fiberPer100g = fiber, densityGramsPerMl = density
                )
            )
        }
    }

    suspend fun importBarcode(barcode: String): FoodEntity? {
            val productCode = Regex("(?<!\\d)\\d{8,14}(?!\\d)").find(barcode.trim())?.value ?: return null
            dao.findFoodByBarcode(productCode)?.let { return it }
            val food = withContext(Dispatchers.IO) {
                val connection = URL("https://world.openfoodfacts.org/api/v2/product/$productCode.json?fields=product_name,nutriments")
                    .openConnection() as HttpURLConnection
                connection.connectTimeout = 8_000
                connection.readTimeout = 8_000
                connection.setRequestProperty("User-Agent", "Claife/1.0 Android")
                try {
                    if (connection.responseCode !in 200..299) throw IOException("Open Food Facts returned ${connection.responseCode}")
                    val response = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
                    if (response.optInt("status") != 1) return@withContext null
                    val product = response.optJSONObject("product") ?: return@withContext null
                    val nutrients = product.optJSONObject("nutriments") ?: return@withContext null
                    val calories = nutrients.optDouble(
                        "energy-kcal_100g",
                        nutrients.optDouble("energy_100g", 0.0) / 4.184
                    )
                    val name = product.optString("product_name").trim()
                    if (name.isBlank()) return@withContext null
                    FoodEntity(
                        name = name,
                        barcode = productCode,
                        caloriesPer100g = calories,
                        proteinPer100g = nutrients.optDouble("proteins_100g", 0.0),
                        carbsPer100g = nutrients.optDouble("carbohydrates_100g", 0.0),
                        fatPer100g = nutrients.optDouble("fat_100g", 0.0),
                        fiberPer100g = nutrients.optDouble("fiber_100g", 0.0)
                    )
                } finally {
                    connection.disconnect()
                }
            } ?: return null
            val id = dao.addFood(food)
            return food.copy(id = id)
    }

    fun selectDate(date: String) {
        runCatching { LocalDate.parse(date) }
            .onSuccess { selectedDateState.value = it.toString() }
    }

    fun observeLogsBetween(fromDate: String, toDate: String) = dao.observeDailyLogsBetween(fromDate, toDate)

    fun logFood(
        food: FoodEntity,
        grams: Double,
        meal: String,
        date: String = selectedDate.value,
        mealStartTime: String? = null,
        mealEndTime: String? = null
    ) {
        if (grams <= 0) return
        val factor = grams / 100.0
        viewModelScope.launch {
            dao.addDailyLog(
                DailyLogEntity(
                    date = date, meal = meal, foodId = food.id, foodName = food.name,
                    quantityGrams = grams, calories = food.caloriesPer100g * factor,
                    proteinGrams = food.proteinPer100g * factor, carbsGrams = food.carbsPer100g * factor,
                    fatGrams = food.fatPer100g * factor, fiberGrams = food.fiberPer100g * factor,
                    mealStartTime = mealStartTime, mealEndTime = mealEndTime
                )
            )
        }
    }

    fun deleteLog(id: Long) = viewModelScope.launch { dao.deleteDailyLog(id) }

    fun deleteMeal(date: String, meal: String) = viewModelScope.launch { dao.deleteMealLogs(date, meal) }
    fun deleteRecipeGroup(groupId: String) = viewModelScope.launch { dao.deleteRecipeLogGroup(groupId) }
    fun setMealTime(date: String, meal: String, time: String) = viewModelScope.launch { dao.updateMealTime(date, meal, time) }

    fun addWalk(distanceKm: Double, durationMinutes: Double, elevationMeters: Double, steps: Int, date: String = selectedDate.value) {
        if (distanceKm <= 0 || durationMinutes <= 0) return
        val weight = profile.value?.weightKg ?: 70.0
        val calories = HealthCalculations.walkingCalories(weight, distanceKm, durationMinutes, elevationMeters)
        viewModelScope.launch {
            dao.addWalkingSession(
                WalkingSessionEntity(
                    date = date, distanceKm = distanceKm, durationMinutes = durationMinutes,
                    elevationGainMeters = elevationMeters, steps = steps,
                    averageSpeedKmh = distanceKm / (durationMinutes / 60.0),
                    weightKg = weight, caloriesBurned = calories
                )
            )
        }
    }

    fun saveProfile(updated: UserProfileEntity) = viewModelScope.launch { dao.saveProfile(updated) }

    suspend fun importBackupJson(contents: String): Int {
        val root = JSONObject(contents)
        if (!root.has("profile") && !root.has("foods") && !root.has("foodDiary") && !root.has("diary")) {
            throw org.json.JSONException("Not a Claife backup")
        }
        val profileJson = root.optJSONObject("profile") ?: JSONObject()
        val clinicalJson = root.optJSONObject("clinicalProfile") ?: JSONObject()
        val current = profile.value ?: UserProfileEntity()
        val importedBirthDate = profileJson.optString("dateOfBirth", current.dateOfBirth.orEmpty())
            .takeIf(String::isNotBlank)
            ?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
            ?.takeIf { !it.isAfter(LocalDate.now()) }
        val updated = current.copy(
            displayName = profileJson.optString("name", profileJson.optString("displayName", current.displayName)),
            dateOfBirth = importedBirthDate?.toString(),
            age = importedBirthDate?.let { Period.between(it, LocalDate.now()).years }
                ?: profileJson.optInt("age", current.age),
            sex = profileJson.optString("sex", current.sex),
            heightCm = profileJson.optDouble("heightCm", profileJson.optDouble("height", current.heightCm)),
            weightKg = profileJson.optDouble("weightKg", profileJson.optDouble("weight", current.weightKg)),
            targetWeightKg = profileJson.optDouble("targetWeightKg", profileJson.optDouble("target", current.targetWeightKg)),
            calorieLimit = profileJson.optInt("calorieLimit", profileJson.optInt("limit", current.calorieLimit)),
            sustainablePlan = profileJson.optBoolean("sustainablePlan", profileJson.optString("plan", "sustainable") != "manual"),
            biologicalSelection = clinicalJson.optString("biologicalSelection", profileJson.optString("biologicalSelection", current.biologicalSelection)),
            isTrans = clinicalJson.optBoolean("isTrans", profileJson.optBoolean("isTrans", current.isTrans)),
            isOnHormones = clinicalJson.optBoolean("isOnHormones", profileJson.optBoolean("isOnHormones", current.isOnHormones)),
            hormoneRegimenList = clinicalJson.optString("hormoneRegimen", clinicalJson.optString("hormoneRegimenList", current.hormoneRegimenList)),
            hormoneDosage = clinicalJson.optString("hormoneDosage", current.hormoneDosage),
            hormoneType = clinicalJson.optString("hormoneType", current.hormoneType),
            hormoneStartDate = clinicalJson.optString("hormoneStartDate", current.hormoneStartDate.orEmpty()).takeIf { it.isNotBlank() },
            monthsAtTargetHormone = clinicalJson.optInt("monthsOnHormones", clinicalJson.optInt("monthsAtTargetHormone", current.monthsAtTargetHormone)),
            hormoneLevelsAtTarget = clinicalJson.optBoolean("hormoneLevelsAtTarget", current.hormoneLevelsAtTarget),
            intersexProfileType = clinicalJson.optString("intersexProfileType", current.intersexProfileType),
            intersexCondition = clinicalJson.optString("intersexCondition", current.intersexCondition),
            customIntersexCondition = clinicalJson.optString("customIntersexCondition", current.customIntersexCondition),
            chromosomes = clinicalJson.optString("chromosomes", current.chromosomes),
            estradiolPgMl = clinicalJson.optNullableDouble("estradiolPgMl", current.estradiolPgMl),
            testosteroneNgDl = clinicalJson.optNullableDouble("testosteroneNgDl", current.testosteroneNgDl),
            bodyFatPercent = clinicalJson.optNullableDouble("bodyFatPercent", current.bodyFatPercent),
            menstrualCycleActive = clinicalJson.optBoolean("menstrualCycleActive", current.menstrualCycleActive),
            cycleTrackingEnabled = clinicalJson.optBoolean("cycleTrackingEnabled", profileJson.optBoolean("cycleTrackingEnabled", current.cycleTrackingEnabled)),
            onboardingComplete = true
        )
        dao.saveProfile(updated)

        var imported = 1
        val foodIds = mutableMapOf<String, Long>()
        val foodsArray = root.optJSONArray("foods") ?: JSONArray()
        for (index in 0 until foodsArray.length()) {
            val item = foodsArray.optJSONObject(index) ?: continue
            val barcode = item.optString("barcode").takeIf { it.isNotBlank() }
            val existingFood = barcode?.let { dao.findFoodByBarcode(it) }
            val food = existingFood ?: FoodEntity(
                name = item.optString("name", "Imported food"),
                barcode = barcode,
                caloriesPer100g = item.optDouble("caloriesPer100g", item.optDouble("calories", 0.0)),
                proteinPer100g = item.optDouble("proteinPer100g", item.optDouble("protein", 0.0)),
                carbsPer100g = item.optDouble("carbsPer100g", item.optDouble("carbs", 0.0)),
                fatPer100g = item.optDouble("fatPer100g", item.optDouble("fat", 0.0)),
                fiberPer100g = item.optDouble("fiberPer100g", item.optDouble("fiber", 0.0)),
                densityGramsPerMl = item.optDouble("densityGramsPerMl", item.optDouble("density", 1.0)),
                servingGrams = item.optDouble("servingGrams", 100.0)
            ).let { it.copy(id = dao.addFood(it)) }
            if (existingFood == null) imported++
            val oldId = item.optString("id")
            if (oldId.isNotBlank()) foodIds[oldId] = food.id
            foodIds[food.name.lowercase()] = food.id
        }

        val diary = root.optJSONArray("foodDiary") ?: root.optJSONArray("diary") ?: JSONArray()
        for (index in 0 until diary.length()) {
            val item = diary.optJSONObject(index) ?: continue
            val name = item.optString("foodName", item.optString("food", item.optString("name", "Food")))
            val rawFoodId = item.optString("foodId")
            val mappedFoodId = foodIds[rawFoodId] ?: foodIds[name.lowercase()]
            val grams = item.optDouble("quantityGrams", item.optDouble("grams", 0.0))
            dao.addDailyLog(
                DailyLogEntity(
                    date = item.optString("date", today),
                    meal = item.optString("meal", "Snack"),
                    foodId = mappedFoodId,
                    foodName = name,
                    quantityGrams = grams,
                    timeEpochMillis = item.optLong("timeEpochMillis", System.currentTimeMillis()),
                    calories = item.optDouble("calories", 0.0),
                    proteinGrams = item.optDouble("proteinGrams", item.optDouble("protein", 0.0)),
                    carbsGrams = item.optDouble("carbsGrams", item.optDouble("carbs", 0.0)),
                    fatGrams = item.optDouble("fatGrams", item.optDouble("fat", 0.0)),
                    fiberGrams = item.optDouble("fiberGrams", item.optDouble("fiber", 0.0)),
                    mealStartTime = item.optString("mealStartTime").takeIf { it.isNotBlank() },
                    mealEndTime = item.optString("mealEndTime").takeIf { it.isNotBlank() },
                    recipeGroupId = item.optString("recipeGroupId").takeIf { it.isNotBlank() },
                    recipeName = item.optString("recipeName").takeIf { it.isNotBlank() }
                )
            )
            imported++
        }

        val walksArray = root.optJSONArray("walking") ?: root.optJSONArray("walks") ?: JSONArray()
        for (index in 0 until walksArray.length()) {
            val item = walksArray.optJSONObject(index) ?: continue
            val distance = item.optDouble("distanceKm", item.optDouble("distance", 0.0))
            val duration = item.optDouble("durationMinutes", item.optDouble("duration", 0.0))
            if (distance <= 0 || duration <= 0) continue
            val weight = updated.weightKg
            dao.addWalkingSession(
                WalkingSessionEntity(
                    date = item.optString("date", today),
                    distanceKm = distance,
                    durationMinutes = duration,
                    elevationGainMeters = item.optDouble("elevationGainMeters", item.optDouble("elevation", 0.0)),
                    steps = item.optInt("steps"),
                    averageSpeedKmh = item.optDouble("averageSpeedKmh", distance / (duration / 60.0)),
                    weightKg = item.optDouble("weightKg", weight),
                    caloriesBurned = item.optDouble("caloriesBurned", item.optDouble("calories", 0.0))
                )
            )
            imported++
        }
        val weightsArray = root.optJSONArray("weight") ?: root.optJSONArray("weights") ?: JSONArray()
        for (index in 0 until weightsArray.length()) {
            val item = weightsArray.optJSONObject(index) ?: continue
            val value = item.optDouble("weightKg", item.optDouble("weight", 0.0))
            if (value <= 0) continue
            dao.addWeight(WeightEntryEntity(date = item.optString("date", today), weightKg = value, note = item.optString("note")))
            imported++
        }

        val medicationIds = mutableMapOf<String, Long>()
        val plans = root.optJSONArray("medicationPlans") ?: root.optJSONArray("medications") ?: JSONArray()
        for (index in 0 until plans.length()) {
            val item = plans.optJSONObject(index) ?: continue
            val name = item.optString("name")
            if (name.isBlank()) continue
            val newId = dao.addMedication(
                MedicationEntity(
                    name = name,
                    dosage = item.optString("dosage"),
                    frequency = item.optString("frequency", "Daily"),
                    scheduledTimes = item.optString("scheduledTimes")
                )
            )
            item.optString("id").takeIf { it.isNotBlank() }?.let { medicationIds[it] = newId }
            medicationIds[name] = newId
            imported++
        }
        val intakes = root.optJSONArray("medicationIntakes") ?: root.optJSONArray("intakes") ?: JSONArray()
        for (index in 0 until intakes.length()) {
            val item = intakes.optJSONObject(index) ?: continue
            val medicationName = item.optString("medication", item.optString("medicationName"))
            val medicationId = medicationIds[item.optString("id")] ?: medicationIds[medicationName] ?: continue
            dao.saveMedicationIntake(
                MedicationIntakeEntity(
                    medicationId = medicationId,
                    medicationName = medicationName,
                    date = item.optString("date", today),
                    taken = item.optBoolean("taken")
                )
            )
            imported++
        }

        val testsArray = root.optJSONArray("bloodTests") ?: JSONArray()
        for (index in 0 until testsArray.length()) {
            val item = testsArray.optJSONObject(index) ?: continue
            val value = item.optDouble("value", Double.NaN)
            if (!value.isFinite()) continue
            val storedDateTime = item.optString("datetime")
            val timeMillis = when {
                item.has("timeEpochMillis") -> item.optLong("timeEpochMillis")
                storedDateTime.isNotBlank() -> runCatching {
                    LocalDateTime.parse(storedDateTime)
                        .atZone(java.time.ZoneId.systemDefault())
                        .toInstant()
                        .toEpochMilli()
                }.getOrDefault(0L)
                else -> 0L
            }
            dao.addBloodTest(
                BloodTestEntity(
                    testName = item.optString("test", item.optString("testName", "Blood test")),
                    value = value,
                    unit = item.optString("unit"),
                    referenceMin = item.optDouble("referenceMin", 0.0),
                    referenceMax = item.optDouble("referenceMax", 0.0),
                    date = item.optString("date", storedDateTime.takeIf { it.isNotBlank() }?.take(10) ?: today),
                    timeEpochMillis = timeMillis
                )
            )
            imported++
        }

        val cycleArray = root.optJSONArray("cycleEntries") ?: JSONArray()
        for (index in 0 until cycleArray.length()) {
            val item = cycleArray.optJSONObject(index) ?: continue
            val date = item.optString("date").takeIf { it.isNotBlank() } ?: continue
            dao.saveCycleEntry(
                CycleEntryEntity(
                    date = date,
                    flowLevel = item.optString("flowLevel", "none"),
                    periodStarted = item.optBoolean("periodStarted"),
                    periodEnded = item.optBoolean("periodEnded"),
                    painLevel = item.optInt("painLevel").coerceIn(0, 10),
                    symptoms = item.optString("symptoms"),
                    mood = item.optString("mood"),
                    discharge = item.optString("discharge"),
                    note = item.optString("note")
                )
            )
            imported++
        }

        val recipesArray = root.optJSONArray("recipes") ?: JSONArray()
        for (index in 0 until recipesArray.length()) {
            val item = recipesArray.optJSONObject(index) ?: continue
            val ingredientsArray = item.optJSONArray("ingredients") ?: JSONArray()
            val mappedIngredients = (0 until ingredientsArray.length()).mapNotNull { ingredientIndex ->
                val ingredient = ingredientsArray.optJSONObject(ingredientIndex) ?: return@mapNotNull null
                val foodId = foodIds[ingredient.optString("foodId")] ?: foodIds[ingredient.optString("foodName").lowercase()]
                    ?: return@mapNotNull null
                val amount = ingredient.optDouble("quantityGrams", ingredient.optDouble("grams", 0.0))
                if (amount <= 0) null else foodId to amount
            }
            val recipeId = dao.addRecipe(
                RecipeEntity(
                    name = item.optString("name", "Imported recipe"),
                    caloriesPerServing = item.optDouble("caloriesPerServing", item.optDouble("calories", 0.0)),
                    proteinPerServing = item.optDouble("proteinPerServing", item.optDouble("protein", 0.0)),
                    carbsPerServing = item.optDouble("carbsPerServing", item.optDouble("carbs", 0.0)),
                    fatPerServing = item.optDouble("fatPerServing", item.optDouble("fat", 0.0)),
                    fiberPerServing = item.optDouble("fiberPerServing", item.optDouble("fiber", 0.0)),
                    totalWeightGrams = item.optDouble("totalWeightGrams", 0.0)
                )
            )
            if (mappedIngredients.isNotEmpty()) {
                dao.addRecipeIngredients(mappedIngredients.map { (foodId, grams) ->
                    RecipeIngredientEntity(recipeId = recipeId, foodId = foodId, quantityGrams = grams)
                })
            }
            imported++
        }

        val shoppingArray = root.optJSONArray("shopping") ?: JSONArray()
        for (index in 0 until shoppingArray.length()) {
            val item = shoppingArray.optJSONObject(index) ?: continue
            val name = item.optString("name")
            if (name.isBlank()) continue
            dao.addShoppingItem(
                ShoppingItemEntity(name = name, isChecked = item.optBoolean("checked"), isRecurring = item.optBoolean("recurring"))
            )
            imported++
        }
        root.optString("note").takeIf { it.isNotBlank() }?.let { dao.saveNote(NoteEntity(text = it)); imported++ }
        return imported
    }

    fun addWeight(weightKg: Double) {
        if (weightKg > 0) viewModelScope.launch {
            dao.addWeight(WeightEntryEntity(date = today, weightKg = weightKg))
            saveProfile((profile.value ?: UserProfileEntity()).copy(weightKg = weightKg))
        }
    }

    fun addMedication(name: String, dosage: String, frequency: String) {
        if (name.isBlank()) return
        viewModelScope.launch { dao.addMedication(MedicationEntity(name = name.trim(), dosage = dosage, frequency = frequency)) }
    }

    fun toggleMedication(medication: MedicationEntity, date: String = selectedDate.value) = viewModelScope.launch {
        val current = medicationIntakes.value.firstOrNull { it.medicationId == medication.id && it.date == date }
        dao.saveMedicationIntake(
            MedicationIntakeEntity(
                id = current?.id ?: 0, medicationId = medication.id, medicationName = medication.name,
                date = date, taken = current?.taken != true,
                takenAtEpochMillis = if (current?.taken == true) null else System.currentTimeMillis()
            )
        )
    }

    fun addBloodTest(
        name: String,
        value: Double,
        unit: String,
        min: Double,
        max: Double,
        dateTime: LocalDateTime = LocalDateTime.now()
    ) {
        if (name.isBlank()) return
        viewModelScope.launch {
            dao.addBloodTest(
                BloodTestEntity(
                    testName = name.trim(), value = value, unit = unit, referenceMin = min, referenceMax = max,
                    date = dateTime.toLocalDate().toString(), timeEpochMillis = dateTime.atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli()
                )
            )
        }
    }

    fun addShoppingItem(name: String, recurring: Boolean) {
        if (name.isBlank()) return
        viewModelScope.launch { dao.addShoppingItem(ShoppingItemEntity(name = name.trim(), isRecurring = recurring)) }
    }

    fun toggleShoppingItem(item: ShoppingItemEntity) = viewModelScope.launch { dao.setShoppingChecked(item.id, !item.isChecked) }
    fun deleteShoppingItem(id: Long) = viewModelScope.launch { dao.deleteShoppingItem(id) }
    fun saveNote(text: String) = viewModelScope.launch { dao.saveNote(NoteEntity(id = latestNote.value?.id ?: 0, text = text)) }
    fun addRecipe(name: String, ingredients: List<Pair<FoodEntity, Double>>) {
        if (name.isBlank() || ingredients.isEmpty() || ingredients.any { it.second <= 0 }) return
        val totalWeight = ingredients.sumOf { it.second }
        val totalCalories = ingredients.sumOf { it.first.caloriesPer100g * it.second / 100.0 }
        val totalProtein = ingredients.sumOf { it.first.proteinPer100g * it.second / 100.0 }
        val totalCarbs = ingredients.sumOf { it.first.carbsPer100g * it.second / 100.0 }
        val totalFat = ingredients.sumOf { it.first.fatPer100g * it.second / 100.0 }
        val totalFiber = ingredients.sumOf { it.first.fiberPer100g * it.second / 100.0 }
        viewModelScope.launch {
            val recipeId = dao.addRecipe(
                RecipeEntity(
                    name = name.trim(),
                    caloriesPerServing = totalCalories,
                    proteinPerServing = totalProtein,
                    carbsPerServing = totalCarbs,
                    fatPerServing = totalFat,
                    fiberPerServing = totalFiber,
                    totalWeightGrams = totalWeight
                )
            )
            dao.addRecipeIngredients(
                ingredients.map { (food, grams) ->
                    RecipeIngredientEntity(recipeId = recipeId, foodId = food.id, quantityGrams = grams)
                }
            )
        }
    }
    fun observeRecipeIngredients(recipeId: Long) = dao.observeRecipeIngredients(recipeId)
    fun logRecipe(
        recipe: RecipeEntity,
        ingredients: List<Pair<RecipeIngredientDetails, Double>>,
        meal: String,
        date: String = selectedDate.value
    ) {
        if (ingredients.isEmpty() || ingredients.any { it.second <= 0 }) return
        viewModelScope.launch {
            val groupId = java.util.UUID.randomUUID().toString()
            ingredients.forEach { (ingredient, grams) ->
                val food = dao.getFood(ingredient.foodId) ?: return@forEach
                val factor = grams / 100.0
                dao.addDailyLog(
                    DailyLogEntity(
                        date = date, meal = meal, foodId = food.id, foodName = food.name,
                        quantityGrams = grams, calories = food.caloriesPer100g * factor,
                        proteinGrams = food.proteinPer100g * factor, carbsGrams = food.carbsPer100g * factor,
                        fatGrams = food.fatPer100g * factor, fiberGrams = food.fiberPer100g * factor,
                        recipeGroupId = groupId, recipeName = recipe.name
                    )
                )
            }
        }
    }

    fun saveCycleEntry(entry: CycleEntryEntity) = viewModelScope.launch { dao.saveCycleEntry(entry) }

    suspend fun legacyBackupJson(): String? {
        val user = dao.observeProfileOnce() ?: return null
        val entries = dao.allDailyLogs()
        val walks = dao.allWalkingSessions()
        val weights = dao.allWeights()
        val intakes = dao.allMedicationIntakes()
        val tests = dao.allBloodTests()
        val medicationPlans = dao.medicationsForExport()
        val foods = dao.foodsForExport()
        val recipes = dao.recipesForExport()
        val shopping = dao.shoppingItemsForExport()
        val cycleEntries = dao.allCycleEntries()
        val note = dao.latestNoteForExport()
        val hasLegacyData = user.onboardingComplete || entries.isNotEmpty() || walks.isNotEmpty() ||
            weights.isNotEmpty() || intakes.isNotEmpty() || tests.isNotEmpty() || medicationPlans.isNotEmpty() ||
            foods.isNotEmpty() || recipes.isNotEmpty() || shopping.isNotEmpty() || cycleEntries.isNotEmpty() || note != null
        if (!hasLegacyData) return null

        return JSONObject().apply {
            put("version", 3)
            put("profile", JSONObject()
                .put("name", user.displayName).put("dateOfBirth", user.dateOfBirth)
                .put("age", user.age).put("sex", user.sex)
                .put("heightCm", user.heightCm).put("weightKg", user.weightKg)
                .put("targetWeightKg", user.targetWeightKg).put("calorieLimit", user.calorieLimit)
                .put("sustainablePlan", user.sustainablePlan).put("activityLevel", user.activityLevel)
                .put("cycleTrackingEnabled", user.cycleTrackingEnabled))
            put("clinicalProfile", JSONObject()
                .put("biologicalSelection", user.biologicalSelection).put("isTrans", user.isTrans)
                .put("isOnHormones", user.isOnHormones).put("hormoneType", user.hormoneType)
                .put("hormoneRegimenList", user.hormoneRegimenList).put("hormoneDosage", user.hormoneDosage)
                .put("hormoneStartDate", user.hormoneStartDate).put("monthsAtTargetHormone", user.monthsAtTargetHormone)
                .put("hormoneLevelsAtTarget", user.hormoneLevelsAtTarget)
                .put("intersexProfileType", user.intersexProfileType).put("intersexCondition", user.intersexCondition)
                .put("customIntersexCondition", user.customIntersexCondition).put("chromosomes", user.chromosomes)
                .put("estradiolPgMl", user.estradiolPgMl).put("testosteroneNgDl", user.testosteroneNgDl)
                .put("bodyFatPercent", user.bodyFatPercent).put("menstrualCycleActive", user.menstrualCycleActive)
                .put("cycleTrackingEnabled", user.cycleTrackingEnabled))
            put("foods", JSONArray().apply {
                foods.forEach { food ->
                    put(JSONObject().put("id", food.id).put("name", food.name).put("barcode", food.barcode)
                        .put("caloriesPer100g", food.caloriesPer100g).put("proteinPer100g", food.proteinPer100g)
                        .put("carbsPer100g", food.carbsPer100g).put("fatPer100g", food.fatPer100g)
                        .put("fiberPer100g", food.fiberPer100g).put("densityGramsPerMl", food.densityGramsPerMl)
                        .put("servingGrams", food.servingGrams))
                }
            })
            put("foodDiary", JSONArray().apply {
                entries.forEach { row ->
                    put(JSONObject().put("date", row.date).put("timeEpochMillis", row.timeEpochMillis)
                        .put("meal", row.meal).put("foodId", row.foodId).put("food", row.foodName)
                        .put("quantityGrams", row.quantityGrams).put("calories", row.calories)
                        .put("proteinGrams", row.proteinGrams).put("carbsGrams", row.carbsGrams)
                        .put("fatGrams", row.fatGrams).put("fiberGrams", row.fiberGrams)
                        .put("mealStartTime", row.mealStartTime).put("mealEndTime", row.mealEndTime)
                        .put("recipeGroupId", row.recipeGroupId).put("recipeName", row.recipeName))
                }
            })
            put("walking", JSONArray().apply {
                walks.forEach { row ->
                    put(JSONObject().put("date", row.date).put("distanceKm", row.distanceKm)
                        .put("durationMinutes", row.durationMinutes).put("elevationGainMeters", row.elevationGainMeters)
                        .put("steps", row.steps).put("caloriesBurned", row.caloriesBurned))
                }
            })
            put("weight", JSONArray().apply {
                weights.forEach { row -> put(JSONObject().put("date", row.date).put("weightKg", row.weightKg).put("note", row.note)) }
            })
            put("medicationPlans", JSONArray().apply {
                medicationPlans.forEach { row ->
                    put(JSONObject().put("id", row.id).put("name", row.name).put("dosage", row.dosage)
                        .put("frequency", row.frequency).put("scheduledTimes", row.scheduledTimes))
                }
            })
            put("medicationIntakes", JSONArray().apply {
                intakes.forEach { row ->
                    put(JSONObject().put("date", row.date).put("medication", row.medicationName)
                        .put("id", row.medicationId).put("taken", row.taken))
                }
            })
            put("bloodTests", JSONArray().apply {
                tests.forEach { row ->
                    put(JSONObject().put("date", row.date).put("test", row.testName).put("value", row.value)
                        .put("unit", row.unit).put("referenceMin", row.referenceMin).put("referenceMax", row.referenceMax)
                        .put("timeEpochMillis", row.timeEpochMillis).put("note", row.note))
                }
            })
            put("recipes", JSONArray().apply {
                recipes.forEach { recipe ->
                    put(JSONObject().put("id", recipe.id).put("name", recipe.name)
                        .put("caloriesPerServing", recipe.caloriesPerServing)
                        .put("proteinPerServing", recipe.proteinPerServing).put("carbsPerServing", recipe.carbsPerServing)
                        .put("fatPerServing", recipe.fatPerServing).put("fiberPerServing", recipe.fiberPerServing)
                        .put("totalWeightGrams", recipe.totalWeightGrams)
                        .put("ingredients", JSONArray().apply {
                            dao.recipeIngredientsForExport(recipe.id).forEach { ingredient ->
                                put(JSONObject().put("foodId", ingredient.foodId).put("quantityGrams", ingredient.quantityGrams))
                            }
                        }))
                }
            })
            put("cycleEntries", JSONArray().apply {
                cycleEntries.forEach { row ->
                    put(JSONObject().put("date", row.date).put("flowLevel", row.flowLevel)
                        .put("periodStarted", row.periodStarted).put("periodEnded", row.periodEnded)
                        .put("painLevel", row.painLevel).put("symptoms", row.symptoms)
                        .put("mood", row.mood).put("discharge", row.discharge).put("note", row.note))
                }
            })
            put("shopping", JSONArray().apply {
                shopping.forEach { item ->
                    put(JSONObject().put("name", item.name).put("isChecked", item.isChecked).put("isRecurring", item.isRecurring))
                }
            })
            put("note", note?.text.orEmpty())
        }.toString()
    }

    fun exportJson(days: Long = 7) = export(days, pdf = false)

    fun exportPdf(days: Long = 7) = export(days, pdf = true)

    private fun export(days: Long, pdf: Boolean) = viewModelScope.launch {
        val to = LocalDate.now()
        val from = to.minusDays(days - 1)
        val fromDate = from.toString()
        val toDate = to.toString()
        val entries = dao.logsForExport(fromDate, toDate)
        val walks = dao.walksForExport(fromDate, toDate)
        val weights = dao.weightsForExport(fromDate, toDate)
        val intakes = dao.intakesForExport(fromDate, toDate)
        val tests = dao.bloodTestsForExport(fromDate, toDate)
        val cycleEntries = dao.allCycleEntries().filter { it.date in fromDate..toDate }
        val medicationPlans = dao.medicationsForExport()
        val savedFoods = dao.foodsForExport()
        val savedRecipes = dao.recipesForExport()
        val shoppingItems = dao.shoppingItemsForExport()
        val user = profile.value ?: UserProfileEntity()
        val clinical = ClinicalMetabolismCalculator.calculate(user)
        val json = JSONObject().apply {
            put("period", JSONObject().put("from", fromDate).put("to", toDate))
            put("profile", JSONObject().put("name", user.displayName).put("dateOfBirth", user.dateOfBirth)
                .put("age", user.age).put("sex", user.sex)
                .put("heightCm", user.heightCm).put("weightKg", user.weightKg)
                .put("targetWeightKg", user.targetWeightKg).put("calorieLimit", user.calorieLimit)
                .put("sustainablePlan", user.sustainablePlan).put("activityLevel", user.activityLevel)
                .put("cycleTrackingEnabled", user.cycleTrackingEnabled))
            put("energyEstimate", JSONObject().put("bmrKcal", energySummary.value.bmr ?: JSONObject.NULL)
                .put("tdeeKcal", energySummary.value.tdee ?: JSONObject.NULL).put("activity", energySummary.value.activityLabel))
            put("clinicalProfile", JSONObject()
                .put("biologicalSelection", user.biologicalSelection)
                .put("isTrans", user.isTrans)
                .put("isOnHormones", user.isOnHormones)
                .put("hormoneType", user.hormoneType)
                .put("hormoneRegimen", user.hormoneRegimenList)
                .put("hormoneDosage", user.hormoneDosage)
                .put("hormoneStartDate", user.hormoneStartDate)
                .put("monthsOnHormones", clinical.monthsOnHormones)
                .put("hormoneLevelsAtTarget", user.hormoneLevelsAtTarget)
                .put("estradiolPgMl", user.estradiolPgMl)
                .put("testosteroneNgDl", user.testosteroneNgDl)
                .put("intersexProfileType", user.intersexProfileType)
                .put("intersexCondition", user.intersexCondition)
                .put("customIntersexCondition", user.customIntersexCondition)
                .put("chromosomes", user.chromosomes)
                .put("bodyFatPercent", user.bodyFatPercent)
                .put("menstrualCycleActive", user.menstrualCycleActive)
                .put("cycleTrackingEnabled", user.cycleTrackingEnabled)
                .put("bmrKcal", clinical.bmrKcal ?: JSONObject.NULL)
                .put("bmrFormula", clinical.formula ?: JSONObject.NULL)
                .put("referenceProfile", clinical.referenceProfile)
                .put("calculationCaveat", clinical.guidanceNote)
                .put("bloodTestReferenceIntervals", "User-entered laboratory intervals are retained; no generic interval is substituted."))
            put("note", latestNote.value?.text.orEmpty())
            put("foods", JSONArray().apply {
                savedFoods.forEach { food ->
                    put(JSONObject().put("id", food.id).put("name", food.name).put("barcode", food.barcode)
                        .put("caloriesPer100g", food.caloriesPer100g).put("proteinPer100g", food.proteinPer100g)
                        .put("carbsPer100g", food.carbsPer100g).put("fatPer100g", food.fatPer100g)
                        .put("fiberPer100g", food.fiberPer100g).put("densityGramsPerMl", food.densityGramsPerMl)
                        .put("servingGrams", food.servingGrams))
                }
            })
            put("recipes", JSONArray().apply {
                savedRecipes.forEach { recipe ->
                    put(JSONObject().put("id", recipe.id).put("name", recipe.name)
                        .put("caloriesPerServing", recipe.caloriesPerServing)
                        .put("proteinPerServing", recipe.proteinPerServing)
                        .put("carbsPerServing", recipe.carbsPerServing)
                        .put("fatPerServing", recipe.fatPerServing)
                        .put("fiberPerServing", recipe.fiberPerServing)
                        .put("totalWeightGrams", recipe.totalWeightGrams)
                        .put("ingredients", JSONArray().apply {
                            dao.recipeIngredientsForExport(recipe.id).forEach { ingredient ->
                                put(JSONObject().put("foodId", ingredient.foodId).put("quantityGrams", ingredient.quantityGrams))
                            }
                        })
                    )
                }
            })
            put("shopping", JSONArray().apply {
                shoppingItems.forEach { item ->
                    put(JSONObject().put("name", item.name).put("isChecked", item.isChecked).put("isRecurring", item.isRecurring))
                }
            })
            put("foodDiary", JSONArray().apply {
                entries.forEach { row ->
                    put(JSONObject().put("date", row.date).put("timeEpochMillis", row.timeEpochMillis).put("meal", row.meal).put("food", row.foodName)
                        .put("quantityGrams", row.quantityGrams).put("calories", row.calories)
                        .put("proteinGrams", row.proteinGrams).put("carbsGrams", row.carbsGrams)
                        .put("fatGrams", row.fatGrams).put("fiberGrams", row.fiberGrams)
                        .put("mealStartTime", row.mealStartTime).put("mealEndTime", row.mealEndTime)
                        .put("recipeGroupId", row.recipeGroupId).put("recipeName", row.recipeName))
                }
            })
            put("walking", JSONArray().apply {
                walks.forEach { row ->
                    put(JSONObject().put("date", row.date).put("distanceKm", row.distanceKm)
                        .put("durationMinutes", row.durationMinutes).put("elevationGainMeters", row.elevationGainMeters)
                        .put("steps", row.steps).put("caloriesBurned", row.caloriesBurned))
                }
            })
            put("weight", JSONArray().apply {
                weights.forEach { row -> put(JSONObject().put("date", row.date).put("weightKg", row.weightKg).put("note", row.note)) }
            })
            put("medicationIntakes", JSONArray().apply {
                intakes.forEach { row ->
                    put(JSONObject().put("date", row.date).put("medication", row.medicationName).put("taken", row.taken))
                }
            })
            put("medicationPlans", JSONArray().apply {
                medicationPlans.forEach { row ->
                    put(JSONObject().put("name", row.name).put("dosage", row.dosage)
                        .put("frequency", row.frequency).put("scheduledTimes", row.scheduledTimes))
                }
            })
            put("bloodTests", JSONArray().apply {
                tests.forEach { row ->
                    put(JSONObject().put("date", row.date).put("test", row.testName).put("value", row.value)
                        .put("unit", row.unit).put("referenceMin", row.referenceMin).put("referenceMax", row.referenceMax)
                        .put("timeEpochMillis", row.timeEpochMillis).put("note", row.note))
                }
            })
            put("cycleEntries", JSONArray().apply {
                cycleEntries.forEach { row ->
                    put(JSONObject().put("date", row.date).put("flowLevel", row.flowLevel)
                        .put("periodStarted", row.periodStarted).put("periodEnded", row.periodEnded)
                        .put("painLevel", row.painLevel).put("symptoms", row.symptoms)
                        .put("mood", row.mood).put("discharge", row.discharge).put("note", row.note))
                }
            })
        }
        val context = getApplication<Application>()
        val exports = File(context.cacheDir, "exports").apply { mkdirs() }
        val extension = if (pdf) "pdf" else "json"
        val file = File(exports, "claife-$fromDate-$toDate.$extension")
        if (pdf) {
            writePdf(file, fromDate, toDate, listOf(
                "Profile: ${user.displayName.ifBlank { "User" }} · ${user.age} years · ${user.heightCm} cm · ${user.weightKg} kg · target ${user.targetWeightKg} kg",
                "Biological profile: ${user.biologicalSelection} · transgender=${user.isTrans} · hormone therapy=${user.isOnHormones}",
                "Hormone type: ${user.hormoneType.ifBlank { "Not specified" }} · regimen: ${user.hormoneRegimenList.ifBlank { "Not specified" }}",
                "Hormone dose: ${user.hormoneDosage.ifBlank { "Not specified" }} · start: ${user.hormoneStartDate ?: "Not specified"} · ${clinical.monthsOnHormones} months",
                "Recent serum levels: estradiol ${user.estradiolPgMl?.toString() ?: "not entered"} pg/mL · testosterone ${user.testosteroneNgDl?.toString() ?: "not entered"} ng/dL",
                "Intersex profile: ${user.intersexCondition.ifBlank { "not specified" }} · chromosomes ${user.chromosomes}",
                "Clinical estimate: BMR ${clinical.bmrKcal?.let { "$it kcal/day" } ?: "not calculated"} (${clinical.formula ?: "no equation"}) · ${clinical.referenceProfile}",
                "Blood test intervals: user-entered laboratory ranges are retained; no generic ranges are substituted.",
                "Energy estimate: BMR ${energySummary.value.bmr?.let { "$it kcal" } ?: "not calculated"} · TDEE ${energySummary.value.tdee?.let { "$it kcal" } ?: "not calculated"} · ${energySummary.value.activityLabel}",
                "Note: ${latestNote.value?.text.orEmpty()}"
            ) + entries.map { "${it.date} · ${it.meal}: ${it.foodName} — ${it.calories.toInt()} kcal" } +
                walks.map { "${it.date} · Walk: ${it.distanceKm} km — ${it.caloriesBurned.toInt()} kcal" } +
                weights.map { "${it.date} · Weight: ${it.weightKg} kg" } +
                intakes.map { "${it.date} · ${it.medicationName}: ${if (it.taken) "taken" else "not taken"}" } +
                medicationPlans.map { "Therapy · ${it.name}: ${it.dosage}, ${it.frequency} ${it.scheduledTimes}" } +
                tests.map { test ->
                    val time = test.timeEpochMillis.takeIf { it != 0L }?.let {
                        java.time.Instant.ofEpochMilli(it).atZone(java.time.ZoneId.systemDefault())
                            .toLocalTime().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm"))
                    }
                    "${test.date}${time?.let { " · $it" }.orEmpty()} · ${test.testName}: ${test.value} ${test.unit} (lab range ${test.referenceMin}–${test.referenceMax})"
                } + cycleEntries.map { "${it.date} · Cycle log: ${it.flowLevel}, pain ${it.painLevel}/10" })
        } else {
            file.writeText(json.toString(2))
        }
        val uri: Uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = if (pdf) "application/pdf" else "application/json"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(Intent.createChooser(send, "Export Claife report").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    private fun writePdf(file: File, from: String, to: String, rows: List<String>) {
        val document = PdfDocument()
        val paint = Paint().apply { textSize = 12f }
        val allLines = listOf("Claife · Health report", "Period: $from – $to", "") + rows.ifEmpty { listOf("No data recorded in this period.") }
        allLines.flatMap { wrapPdfLine(it) }.chunked(38).forEachIndexed { index, pageLines ->
            val page = document.startPage(PdfDocument.PageInfo.Builder(595, 842, index + 1).create())
            pageLines.forEachIndexed { lineIndex, line ->
                page.canvas.drawText(line, 40f, 50f + lineIndex * 20f, paint)
            }
            document.finishPage(page)
        }
        file.outputStream().use(document::writeTo)
        document.close()
    }

    private fun wrapPdfLine(line: String, maxCharacters: Int = 86): List<String> {
        if (line.length <= maxCharacters) return listOf(line)
        val wrapped = mutableListOf<String>()
        var remainder = line
        while (remainder.length > maxCharacters) {
            val splitAt = remainder.lastIndexOf(' ', maxCharacters).takeIf { it > 0 } ?: maxCharacters
            wrapped += remainder.substring(0, splitAt)
            remainder = remainder.substring(splitAt).trimStart()
        }
        if (remainder.isNotEmpty()) wrapped += remainder
        return wrapped
    }
}
