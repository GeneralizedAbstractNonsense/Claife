package com.claife.domain

import com.claife.data.UserProfileEntity
import com.claife.data.WalkingSessionEntity
import kotlin.math.roundToInt

data class EnergySummary(
    val bmr: Int?,
    val tdee: Int?,
    val activityLabel: String,
    val averageWalkingMinutesPerDay: Double,
    val averageWalkingCaloriesPerDay: Double = 0.0
)

object HealthCalculations {
    fun walkingCalories(
        weightKg: Double,
        distanceKm: Double,
        durationMinutes: Double,
        elevationGainMeters: Double
    ): Double {
        require(
            weightKg.isFinite() && distanceKm.isFinite() && durationMinutes.isFinite() &&
                elevationGainMeters.isFinite() && weightKg > 0.0 && distanceKm > 0.0 &&
                durationMinutes > 0.0 && elevationGainMeters >= 0.0
        )
        val speedMetersPerMinute = distanceKm * 1000.0 / durationMinutes
        val grade = if (distanceKm > 0.0) {
            (elevationGainMeters / (distanceKm * 1000.0)).coerceAtLeast(0.0)
        } else {
            0.0
        }
        val oxygenCost = 3.5 + 0.1 * speedMetersPerMinute + 1.8 * speedMetersPerMinute * grade
        val netOxygenCost = (oxygenCost - 3.5).coerceAtLeast(0.0)
        return netOxygenCost * weightKg / 200.0 * durationMinutes
    }

    fun energySummary(
        profile: UserProfileEntity,
        recentWalks: List<WalkingSessionEntity>
    ): EnergySummary {
        val bmr = ClinicalMetabolismCalculator.calculate(profile).bmrKcal
        val validWalks = recentWalks.filter {
            it.durationMinutes.isFinite() && it.durationMinutes > 0.0 &&
                it.caloriesBurned.isFinite() && it.caloriesBurned >= 0.0
        }
        val minutesPerDay = validWalks.sumOf { it.durationMinutes } / 7.0
        val activity = if (validWalks.isEmpty()) "No walks logged in the period"
            else "${validWalks.size} walk sessions logged in the period"
        val averageWalkingCalories = validWalks.sumOf { it.caloriesBurned } / 7.0
        val tdee = bmr?.let { (it * 1.2 + averageWalkingCalories).roundToInt() }
        return EnergySummary(bmr, tdee, activity, minutesPerDay, averageWalkingCalories)
    }

    fun calorieGoal(profile: UserProfileEntity, summary: EnergySummary): Int? {
        if (!profile.sustainablePlan) return profile.calorieLimit
        val bmr = ClinicalMetabolismCalculator.calculate(profile).bmrKcal ?: return null
        val tdee = (bmr * 1.2 + summary.averageWalkingCaloriesPerDay).roundToInt()
        if (profile.targetWeightKg >= profile.weightKg) return tdee
        if ((ClinicalMetabolismCalculator.ageFromProfile(profile) ?: 0) < 18) return null
        return (tdee - (tdee * 0.1).roundToInt().coerceAtMost(500)).coerceAtLeast(1)
    }
}
