package com.claife.domain

import com.claife.data.UserProfileEntity
import com.claife.data.WalkingSessionEntity
import kotlin.math.max

data class EnergySummary(
    val bmr: Int,
    val tdee: Int,
    val activityLabel: String,
    val averageWalkingMinutesPerDay: Double
)

object HealthCalculations {
    fun walkingCalories(
        weightKg: Double,
        distanceKm: Double,
        durationMinutes: Double,
        elevationGainMeters: Double
    ): Double {
        require(weightKg > 0.0 && distanceKm > 0.0 && durationMinutes > 0.0)
        val speedMetersPerMinute = distanceKm * 1000.0 / durationMinutes
        val grade = if (distanceKm > 0.0) {
            (elevationGainMeters / (distanceKm * 1000.0)).coerceAtLeast(0.0)
        } else {
            0.0
        }
        val oxygenCost = 3.5 + 0.1 * speedMetersPerMinute + 1.8 * speedMetersPerMinute * grade
        val mets = oxygenCost / 3.5
        return mets * 3.5 * weightKg / 200.0 * durationMinutes
    }

    fun energySummary(
        profile: UserProfileEntity,
        recentWalks: List<WalkingSessionEntity>
    ): EnergySummary {
        val sexAdjustment = when (profile.sex.lowercase()) {
            "male", "uomo" -> 5.0
            "female", "donna" -> -161.0
            else -> -78.0
        }
        val bmr = (10 * profile.weightKg + 6.25 * profile.heightCm -
            5 * profile.age + sexAdjustment).toInt().coerceAtLeast(0)
        val minutesPerDay = recentWalks.sumOf { it.durationMinutes } / 7.0
        val activity = when {
            minutesPerDay < 10 -> "Sedentaria"
            minutesPerDay < 30 -> "Leggera"
            minutesPerDay < 60 -> "Moderata"
            else -> "Attiva"
        }
        val averageWalkingCalories = recentWalks.sumOf { it.caloriesBurned } / 7.0
        val tdee = (bmr * 1.2 + averageWalkingCalories).toInt()
        return EnergySummary(bmr, tdee, activity, minutesPerDay)
    }

    fun calorieGoal(profile: UserProfileEntity, summary: EnergySummary): Int {
        if (!profile.sustainablePlan) return profile.calorieLimit
        val healthyFloor = if (profile.sex.equals("male", true)) 1500 else 1200
        val sustainableDeficit = max(200, (summary.tdee * 0.15).toInt()).coerceAtMost(500)
        return (summary.tdee - sustainableDeficit).coerceAtLeast(healthyFloor)
    }
}
