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
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONArray
import org.json.JSONObject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class ClaifeViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = ClaifeDatabase.getInstance(application).claifeDao()
    val today: String = LocalDate.now().toString()
    val foods = dao.observeFoods().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val logs = dao.observeDailyLogs(today).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val walks = dao.observeWalkingSince(LocalDate.now().minusDays(6).toString())
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val weights = dao.observeWeights().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val medications = dao.observeMedications().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val medicationIntakes = dao.observeMedicationIntakes(today)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val bloodTests = dao.observeBloodTests().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val recipes = dao.observeRecipes().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val shoppingItems = dao.observeShoppingItems().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    val latestNote = dao.observeLatestNote().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val profile = dao.observeProfile().stateIn(
        viewModelScope, SharingStarted.WhileSubscribed(5_000), UserProfileEntity()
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
            if (dao.observeSpoonsOnce().isEmpty()) {
                dao.addSpoon(SpecialSpoonEntity(name = "Level teaspoon", volumeMl = 5.0))
                dao.addSpoon(SpecialSpoonEntity(name = "Heaped teaspoon", volumeMl = 7.5, isHeaped = true))
                dao.addSpoon(SpecialSpoonEntity(name = "Level tablespoon", volumeMl = 15.0))
                dao.addSpoon(SpecialSpoonEntity(name = "Heaped tablespoon", volumeMl = 22.5, isHeaped = true))
                dao.addSpoon(SpecialSpoonEntity(name = "Ladle", volumeMl = 100.0))
            }
        }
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
            if (!barcode.matches(Regex("\\d{8,14}"))) return null
            dao.findFoodByBarcode(barcode)?.let { return it }
            val food = withContext(Dispatchers.IO) {
                val connection = URL("https://world.openfoodfacts.org/api/v2/product/$barcode.json?fields=product_name,nutriments")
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
                        barcode = barcode,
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

    fun logFood(food: FoodEntity, grams: Double, meal: String) {
        if (grams <= 0) return
        val factor = grams / 100.0
        viewModelScope.launch {
            dao.addDailyLog(
                DailyLogEntity(
                    date = today, meal = meal, foodId = food.id, foodName = food.name,
                    quantityGrams = grams, calories = food.caloriesPer100g * factor,
                    proteinGrams = food.proteinPer100g * factor, carbsGrams = food.carbsPer100g * factor,
                    fatGrams = food.fatPer100g * factor, fiberGrams = food.fiberPer100g * factor
                )
            )
        }
    }

    fun deleteLog(id: Long) = viewModelScope.launch { dao.deleteDailyLog(id) }

    fun addWalk(distanceKm: Double, durationMinutes: Double, elevationMeters: Double, steps: Int) {
        if (distanceKm <= 0 || durationMinutes <= 0) return
        val weight = profile.value?.weightKg ?: 70.0
        val calories = HealthCalculations.walkingCalories(weight, distanceKm, durationMinutes, elevationMeters)
        viewModelScope.launch {
            dao.addWalkingSession(
                WalkingSessionEntity(
                    date = today, distanceKm = distanceKm, durationMinutes = durationMinutes,
                    elevationGainMeters = elevationMeters, steps = steps,
                    averageSpeedKmh = distanceKm / (durationMinutes / 60.0),
                    weightKg = weight, caloriesBurned = calories
                )
            )
        }
    }

    fun saveProfile(updated: UserProfileEntity) = viewModelScope.launch { dao.saveProfile(updated) }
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

    fun toggleMedication(medication: MedicationEntity) = viewModelScope.launch {
        val current = medicationIntakes.value.firstOrNull { it.medicationId == medication.id }
        dao.saveMedicationIntake(
            MedicationIntakeEntity(
                id = current?.id ?: 0, medicationId = medication.id, medicationName = medication.name,
                date = today, taken = current?.taken != true,
                takenAtEpochMillis = if (current?.taken == true) null else System.currentTimeMillis()
            )
        )
    }

    fun addBloodTest(name: String, value: Double, unit: String, min: Double, max: Double) {
        if (name.isBlank()) return
        viewModelScope.launch {
            dao.addBloodTest(BloodTestEntity(testName = name.trim(), value = value, unit = unit, referenceMin = min, referenceMax = max, date = today))
        }
    }

    fun addShoppingItem(name: String, recurring: Boolean) {
        if (name.isBlank()) return
        viewModelScope.launch { dao.addShoppingItem(ShoppingItemEntity(name = name.trim(), isRecurring = recurring)) }
    }

    fun toggleShoppingItem(item: ShoppingItemEntity) = viewModelScope.launch { dao.setShoppingChecked(item.id, !item.isChecked) }
    fun deleteShoppingItem(id: Long) = viewModelScope.launch { dao.deleteShoppingItem(id) }
    fun saveNote(text: String) = viewModelScope.launch { dao.saveNote(NoteEntity(id = latestNote.value?.id ?: 0, text = text)) }
    fun addRecipe(name: String, calories: Double, protein: Double, carbs: Double, fat: Double) {
        if (name.isBlank()) return
        viewModelScope.launch {
            dao.addRecipe(RecipeEntity(name = name.trim(), caloriesPerServing = calories, proteinPerServing = protein, carbsPerServing = carbs, fatPerServing = fat))
        }
    }
    fun logRecipe(recipe: RecipeEntity, meal: String) {
        viewModelScope.launch {
            dao.addDailyLog(
                DailyLogEntity(
                    date = today, meal = meal, foodName = recipe.name, quantityGrams = 1.0,
                    calories = recipe.caloriesPerServing, proteinGrams = recipe.proteinPerServing,
                    carbsGrams = recipe.carbsPerServing, fatGrams = recipe.fatPerServing
                )
            )
        }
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
        val medicationPlans = dao.medicationsForExport()
        val user = profile.value ?: UserProfileEntity()
        val clinical = ClinicalMetabolismCalculator.calculate(user)
        val json = JSONObject().apply {
            put("period", JSONObject().put("from", fromDate).put("to", toDate))
            put("profile", JSONObject().put("name", user.displayName).put("age", user.age).put("sex", user.sex)
                .put("heightCm", user.heightCm).put("weightKg", user.weightKg)
                .put("targetWeightKg", user.targetWeightKg).put("calorieLimit", user.calorieLimit)
                .put("sustainablePlan", user.sustainablePlan).put("activityLevel", user.activityLevel))
            put("energyEstimate", JSONObject().put("bmrKcal", energySummary.value.bmr)
                .put("tdeeKcal", energySummary.value.tdee).put("activity", energySummary.value.activityLabel))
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
                .put("bmrKcal", clinical.bmrKcal)
                .put("bmrFormula", clinical.formula)
                .put("referenceProfile", clinical.referenceProfile)
                .put("ironReferenceMgPerDay", clinical.ironTargetMg)
                .put("bloodTestReferenceIntervals", "User-entered laboratory intervals are retained; no generic interval is substituted."))
            put("note", latestNote.value?.text.orEmpty())
            put("foodDiary", JSONArray().apply {
                entries.forEach { row ->
                    put(JSONObject().put("date", row.date).put("meal", row.meal).put("food", row.foodName)
                        .put("quantityGrams", row.quantityGrams).put("calories", row.calories)
                        .put("proteinGrams", row.proteinGrams).put("carbsGrams", row.carbsGrams)
                        .put("fatGrams", row.fatGrams).put("fiberGrams", row.fiberGrams))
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
                        .put("unit", row.unit).put("referenceMin", row.referenceMin).put("referenceMax", row.referenceMax))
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
                "Clinical estimate: BMR ${clinical.bmrKcal} kcal/day (${clinical.formula}) · ${clinical.referenceProfile} reference profile · iron ${clinical.ironTargetMg} mg/day",
                "Blood test intervals: user-entered laboratory ranges are retained; no generic ranges are substituted.",
                "Energy estimate: BMR ${energySummary.value.bmr} kcal · TDEE ${energySummary.value.tdee} kcal · ${energySummary.value.activityLabel}",
                "Note: ${latestNote.value?.text.orEmpty()}"
            ) + entries.map { "${it.date} · ${it.meal}: ${it.foodName} — ${it.calories.toInt()} kcal" } +
                walks.map { "${it.date} · Walk: ${it.distanceKm} km — ${it.caloriesBurned.toInt()} kcal" } +
                weights.map { "${it.date} · Weight: ${it.weightKg} kg" } +
                intakes.map { "${it.date} · ${it.medicationName}: ${if (it.taken) "taken" else "not taken"}" } +
                medicationPlans.map { "Therapy · ${it.name}: ${it.dosage}, ${it.frequency} ${it.scheduledTimes}" } +
                tests.map { "${it.date} · ${it.testName}: ${it.value} ${it.unit} (lab range ${it.referenceMin}–${it.referenceMax})" })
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
