package com.claife.domain

import com.claife.data.UserProfileEntity
import com.claife.data.WalkingSessionEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.assertThrows
import org.junit.Test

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
    fun recentWalkingContributesToTdeeAndActivityClassification() {
        val profile = UserProfileEntity(weightKg = 70.0, heightCm = 170.0, age = 30)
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

        assertTrue(active.tdee > sedentary.tdee)
        assertEquals("Leggera", active.activityLabel)
    }
}
