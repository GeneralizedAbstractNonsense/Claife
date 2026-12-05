package com.claife.domain

import com.claife.data.UserProfileEntity
import java.time.LocalDate
import java.time.Period
import java.time.format.DateTimeParseException
import kotlin.math.roundToInt

data class ClinicalProfileSummary(
    val bmrKcal: Int?,
    val formula: String?,
    val referenceProfile: String,
    val monthsOnHormones: Int,
    val guidanceNote: String
)

object ClinicalMetabolismCalculator {
    fun calculate(profile: UserProfileEntity, today: LocalDate = LocalDate.now()): ClinicalProfileSummary {
        val bodyFat = profile.bodyFatPercent
        val age = ageFromProfile(profile, today)
        val hasValidAdultWeight = age != null && age >= 18 &&
            profile.weightKg.isFinite() && profile.weightKg > 0.0
        val useKatchMcArdle = bodyFat != null && bodyFat in 1.0..99.0
        val equationCoefficient = when (profile.sex.lowercase()) {
            "female" -> -161.0
            "male" -> 5.0
            else -> null
        }
        val canUseMifflin = hasValidAdultWeight && equationCoefficient != null &&
            profile.heightCm.isFinite() && profile.heightCm > 0.0
        val bmr = when {
            !hasValidAdultWeight -> null
            useKatchMcArdle -> (370.0 + 21.6 * profile.weightKg * (1.0 - bodyFat!! / 100.0)).roundToInt()
            canUseMifflin -> (10.0 * profile.weightKg + 6.25 * profile.heightCm - 5.0 * age!! + equationCoefficient!!).roundToInt()
            else -> null
        }
        val formula = when {
            bmr == null -> null
            useKatchMcArdle -> "Katch–McArdle"
            else -> "Mifflin–St Jeor"
        }
        val reference = when {
            useKatchMcArdle && bmr != null -> "Body-fat equation; no sex coefficient"
            canUseMifflin && bmr != null -> "${profile.sex.replaceFirstChar { it.uppercase() }} Mifflin coefficient"
            else -> "Not selected"
        }
        val note = when {
            !hasValidAdultWeight -> "These population equations are not intended for people under 18 or incomplete profiles."
            bmr == null -> "Select an equation coefficient only if appropriate; otherwise discuss an estimate with a qualified clinician."
            else -> "Estimate only, not a measured value or clinical prescription. Gender identity, hormone therapy and intersex status do not adjust this equation."
        }
        return ClinicalProfileSummary(
            bmrKcal = bmr,
            formula = formula,
            referenceProfile = reference,
            monthsOnHormones = monthsOnHormones(profile, today),
            guidanceNote = note
        )
    }

    fun monthsOnHormones(profile: UserProfileEntity, today: LocalDate = LocalDate.now()): Int {
        if (!profile.isOnHormones) return 0
        if (profile.monthsAtTargetHormone > 0) return profile.monthsAtTargetHormone
        val startDate = profile.hormoneStartDate ?: return 0
        val start = try {
            LocalDate.parse(startDate)
        } catch (_: DateTimeParseException) {
            return 0
        }
        return Period.between(start, today).toTotalMonths().coerceAtLeast(0).toInt()
    }

    fun ageFromProfile(profile: UserProfileEntity, today: LocalDate = LocalDate.now()): Int? {
        val dateOfBirth = profile.dateOfBirth?.takeIf(String::isNotBlank) ?: return profile.age
        val birthDate = try {
            LocalDate.parse(dateOfBirth)
        } catch (_: DateTimeParseException) {
            return null
        }
        return if (birthDate.isAfter(today)) null else Period.between(birthDate, today).years
    }
}
