package com.claife.domain

import com.claife.data.UserProfileEntity
import java.time.LocalDate
import java.time.Period
import java.time.format.DateTimeParseException

data class ClinicalProfileSummary(
    val bmrKcal: Int,
    val formula: String,
    val referenceProfile: String,
    val ironTargetMg: Int,
    val monthsOnHormones: Int,
    val guidanceNote: String?
)

object ClinicalMetabolismCalculator {
    private const val FEMALE_OFFSET = -161.0
    private const val MALE_OFFSET = 5.0
    private const val INTERMEDIATE_OFFSET = -78.0
    private const val TRANSITION_MONTHS = 6

    fun calculate(profile: UserProfileEntity, today: LocalDate = LocalDate.now()): ClinicalProfileSummary {
        val offset = mifflinOffset(profile, today)
        val bodyFat = profile.bodyFatPercent
        val katchMcArdle = bodyFat != null && bodyFat in 1.0..99.0
        val bmr = if (katchMcArdle) {
            (370.0 + 21.6 * profile.weightKg * (1.0 - bodyFat!! / 100.0)).toInt()
        } else {
            (10.0 * profile.weightKg + 6.25 * profile.heightCm - 5.0 * profile.age + offset).toInt()
        }.coerceAtLeast(0)
        val referenceProfile = if (offset <= INTERMEDIATE_OFFSET) "F" else "M"
        val note = when (profile.intersexCondition.lowercase()) {
            "turner" -> "Consider discussing calcium and vitamin D needs with your clinician."
            "klinefelter" -> "Consider discussing body composition and insulin-resistance screening with your clinician."
            "cais", "pais" -> "The reference profile is an estimate; use laboratory and clinician guidance."
            "cah" -> "Electrolyte and adrenal monitoring should follow your clinician's plan."
            else -> null
        }
        return ClinicalProfileSummary(
            bmrKcal = bmr,
            formula = if (katchMcArdle) "Katch–McArdle" else "Mifflin–St Jeor",
            referenceProfile = referenceProfile,
            ironTargetMg = if (profile.menstrualCycleActive) 18 else 8,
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

    private fun mifflinOffset(profile: UserProfileEntity, today: LocalDate): Double {
        val female = FEMALE_OFFSET
        val male = MALE_OFFSET
        val months = monthsOnHormones(profile, today)
        val reachedTarget = profile.hormoneLevelsAtTarget
        val condition = profile.intersexCondition.lowercase()

        if (profile.biologicalSelection == "N") {
            if (profile.intersexProfileType == "condition") {
                when (condition) {
                    "turner", "cais", "pais" -> return female
                    "klinefelter" -> {
                        if (!profile.isOnHormones || profile.hormoneType != "testosterone") return INTERMEDIATE_OFFSET
                        return transition(INTERMEDIATE_OFFSET, male, months, reachedTarget)
                    }
                }
            }
            val base = if (profile.chromosomes == "XY") male else female
            return if (profile.isOnHormones) {
                transition(base, hormoneOffset(profile.hormoneType, base), months, reachedTarget)
            } else {
                base
            }
        }

        val selected = if (profile.biologicalSelection == "M") male else female
        if (!profile.isTrans) {
            return if (profile.isOnHormones) {
                transition(selected, hormoneOffset(profile.hormoneType, selected), months, reachedTarget)
            } else {
                selected
            }
        }
        val endogenous = if (profile.biologicalSelection == "F") male else female
        val affirmed = if (profile.biologicalSelection == "F") female else male
        return if (profile.isOnHormones) {
            transition(endogenous, hormoneOffset(profile.hormoneType, affirmed), months, reachedTarget)
        } else {
            endogenous
        }
    }

    private fun hormoneOffset(type: String, fallback: Double): Double = when (type) {
        "estrogen" -> FEMALE_OFFSET
        "testosterone" -> MALE_OFFSET
        else -> fallback
    }

    private fun transition(start: Double, end: Double, months: Int, reachedTarget: Boolean): Double {
        if (reachedTarget || months >= TRANSITION_MONTHS) return end
        val progress = months.coerceAtLeast(0).toDouble() / TRANSITION_MONTHS
        return start + (end - start) * progress
    }
}
