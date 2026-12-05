package com.claife.domain

import com.claife.data.UserProfileEntity
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Test

class ClinicalMetabolismCalculatorTest {
    private val today = LocalDate.of(2026, 12, 1)

    @Test
    fun transProfileUsesEndogenousOffsetWithoutHormonesThenTransitions() {
        val profile = UserProfileEntity(biologicalSelection = "F", isTrans = true)
        val withoutHormones = ClinicalMetabolismCalculator.calculate(profile, today)
        val threeMonths = ClinicalMetabolismCalculator.calculate(
            profile.copy(isOnHormones = true, hormoneType = "estrogen", monthsAtTargetHormone = 3),
            today
        )
        val sixMonths = ClinicalMetabolismCalculator.calculate(
            profile.copy(isOnHormones = true, hormoneType = "estrogen", monthsAtTargetHormone = 6),
            today
        )

        assertEquals(1586, withoutHormones.bmrKcal)
        assertEquals(1503, threeMonths.bmrKcal)
        assertEquals(1420, sixMonths.bmrKcal)
    }

    @Test
    fun nonBinaryKlinefelterProfileTransitionsToMaleReferenceOnTestosterone() {
        val profile = UserProfileEntity(
            biologicalSelection = "N",
            intersexProfileType = "condition",
            intersexCondition = "klinefelter",
            isOnHormones = true,
            hormoneType = "testosterone",
            monthsAtTargetHormone = 6
        )

        assertEquals(1586, ClinicalMetabolismCalculator.calculate(profile, today).bmrKcal)
    }

    @Test
    fun clinicianConfirmedTargetHormonesCompletesTransitionBeforeSixMonths() {
        val profile = UserProfileEntity(
            biologicalSelection = "F",
            isTrans = true,
            isOnHormones = true,
            hormoneType = "estrogen",
            monthsAtTargetHormone = 2,
            hormoneLevelsAtTarget = true
        )

        assertEquals(1420, ClinicalMetabolismCalculator.calculate(profile, today).bmrKcal)
    }

    @Test
    fun bodyFatTakesPriorityAndIronDependsOnActiveCycle() {
        val profile = UserProfileEntity(bodyFatPercent = 25.0)
        val noCycle = ClinicalMetabolismCalculator.calculate(profile, today)
        val withCycle = ClinicalMetabolismCalculator.calculate(profile.copy(menstrualCycleActive = true), today)

        assertEquals("Katch–McArdle", noCycle.formula)
        assertEquals(1504, noCycle.bmrKcal)
        assertEquals(8, noCycle.ironTargetMg)
        assertEquals(18, withCycle.ironTargetMg)
    }
}
