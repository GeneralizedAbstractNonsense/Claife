package com.claife.domain

import com.claife.data.UserProfileEntity
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ClinicalMetabolismCalculatorTest {
    private val today = LocalDate.of(2026, 12, 1)

    @Test
    fun hormoneAndGenderIdentityDoNotChangeMifflinCoefficient() {
        val baseline = UserProfileEntity(sex = "female", biologicalSelection = "F")
        val withHormones = baseline.copy(
            biologicalSelection = "M",
            isTrans = true,
            isOnHormones = true,
            hormoneType = "testosterone",
            monthsAtTargetHormone = 12
        )

        assertEquals(1420, ClinicalMetabolismCalculator.calculate(baseline, today).bmrKcal)
        assertEquals(1420, ClinicalMetabolismCalculator.calculate(withHormones, today).bmrKcal)
        assertEquals("Female Mifflin coefficient", ClinicalMetabolismCalculator.calculate(withHormones, today).referenceProfile)
    }

    @Test
    fun bodyFatEstimateTakesPriorityAndCycleDoesNotCreateAnIronTarget() {
        val profile = UserProfileEntity(bodyFatPercent = 25.0)
        val withoutCycle = ClinicalMetabolismCalculator.calculate(profile, today)
        val withCycle = ClinicalMetabolismCalculator.calculate(profile.copy(menstrualCycleActive = true), today)

        assertEquals("Katch–McArdle", withoutCycle.formula)
        assertEquals(1504, withoutCycle.bmrKcal)
        assertEquals(withoutCycle.bmrKcal, withCycle.bmrKcal)
        assertEquals(
            withoutCycle.bmrKcal,
            ClinicalMetabolismCalculator.calculate(profile.copy(heightCm = 0.0), today).bmrKcal
        )
    }

    @Test
    fun incompleteOrUnderageProfilesDoNotReceiveAnEnergyEstimate() {
        val underage = ClinicalMetabolismCalculator.calculate(UserProfileEntity(age = 17), today)
        val noCoefficient = ClinicalMetabolismCalculator.calculate(UserProfileEntity(sex = "other"), today)

        assertNull(underage.bmrKcal)
        assertNull(noCoefficient.bmrKcal)
        assertNull(noCoefficient.formula)
    }
}
