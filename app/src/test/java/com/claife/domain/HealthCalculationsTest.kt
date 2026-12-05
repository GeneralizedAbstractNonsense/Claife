package com.claife.domain

import com.claife.data.UserProfileEntity
import com.claife.data.WalkingSessionEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.assertThrows
import org.junit.Test
import kotlin.math.roundToInt

class HealthCalculationsTest {
    @Test
    fun uphillWalkUsesMoreEnergyThanFlatWalk() {
        val flat = HealthCalculations.walkingCalories(70.0, 5.0, 60.0, 0.0)
        val uphill = HealthCalculations.walkingCalories(70.0, 5.0, 60.0, 100.0)

        assertTrue(uphill > flat)
        assertThrows(IllegalArgumentException::class.java) {
            HealthCalculations.walkingCalories(70.0, 0.0, 60.0, 0.0)
        }
    }

    @Test
    fun recentWalkingContributesToEstimateButDoesNotClassifyUnobservedActivity() {
        val profile = UserProfileEntity(
            weightKg = 70.0, heightCm = 170.0, age = 30, targetWeightKg = 70.0
        )
        val sedentary = HealthCalculations.energySummary(profile, emptyList())
        val active = HealthCalculations.energySummary(
            profile,
            List(3) {
                WalkingSessionEntity(
                    date = "2026-12-05", distanceKm = 5.0, durationMinutes = 60.0,
                    averageSpeedKmh = 5.0, weightKg = 70.0, caloriesBurned = 250.0
                )
            }
        )

        val tdee = active.tdee ?: error("Expected a complete adult estimate.")
        assertTrue(tdee > (sedentary.tdee ?: 0))
        assertEquals("No walks logged in the period", sedentary.activityLabel)
        assertEquals("3 walk sessions logged in the period", active.activityLabel)
        val lossGoal = HealthCalculations.calorieGoal(profile.copy(targetWeightKg = 60.0), active)
        assertEquals(tdee - (tdee * 0.1).roundToInt().coerceAtMost(500), lossGoal)
        val maintenanceGoal = HealthCalculations.calorieGoal(profile, active)
        assertEquals(tdee, maintenanceGoal)
        val updatedWeightGoal = HealthCalculations.calorieGoal(
            profile.copy(weightKg = 80.0, targetWeightKg = 80.0), active
        )
        assertTrue(updatedWeightGoal!! > maintenanceGoal!!)
        assertEquals(null, HealthCalculations.calorieGoal(profile.copy(age = 17, targetWeightKg = 60.0), active))
    }

    @Test
    fun maintenanceGoalAndManualTargetWorkWithoutInventingAWeightLossFloor() {
        val profile = UserProfileEntity(age = 30, weightKg = 70.0, targetWeightKg = 70.0)
        val summary = HealthCalculations.energySummary(profile, emptyList())
        assertEquals(summary.tdee, HealthCalculations.calorieGoal(profile, summary))
        assertEquals(1800, HealthCalculations.calorieGoal(profile.copy(sustainablePlan = false), summary))
        assertEquals(null, HealthCalculations.calorieGoal(profile.copy(sex = "other", targetWeightKg = 60.0), summary))
    }
}
