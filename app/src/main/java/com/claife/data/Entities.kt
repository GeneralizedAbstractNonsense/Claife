package com.claife.data

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.ColumnInfo

@Entity(indices = [Index("barcode"), Index("name")])
data class FoodEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val barcode: String? = null,
    val caloriesPer100g: Double,
    val proteinPer100g: Double = 0.0,
    val carbsPer100g: Double = 0.0,
    val fatPer100g: Double = 0.0,
    val fiberPer100g: Double = 0.0,
    val densityGramsPerMl: Double = 1.0,
    @ColumnInfo(defaultValue = "100.0") val servingGrams: Double = 100.0,
    val isFavorite: Boolean = false
)

@Entity(
    indices = [Index("date"), Index("foodId")],
    foreignKeys = [ForeignKey(
        entity = FoodEntity::class,
        parentColumns = ["id"],
        childColumns = ["foodId"],
        onDelete = ForeignKey.SET_NULL
    )]
)
data class DailyLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val date: String,
    val meal: String,
    val foodId: Long? = null,
    val foodName: String,
    val quantityGrams: Double,
    val timeEpochMillis: Long = System.currentTimeMillis(),
    val calories: Double,
    val proteinGrams: Double = 0.0,
    val carbsGrams: Double = 0.0,
    val fatGrams: Double = 0.0,
    val fiberGrams: Double = 0.0,
    @ColumnInfo(defaultValue = "NULL") val mealStartTime: String? = null,
    @ColumnInfo(defaultValue = "NULL") val mealEndTime: String? = null,
    @ColumnInfo(defaultValue = "NULL") val recipeGroupId: String? = null,
    @ColumnInfo(defaultValue = "NULL") val recipeName: String? = null
)

@Entity(indices = [Index(value = ["date"], unique = true)])
data class CycleEntryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val date: String,
    val flowLevel: String = "none",
    val periodStarted: Boolean = false,
    val periodEnded: Boolean = false,
    val painLevel: Int = 0,
    val symptoms: String = "",
    val mood: String = "",
    val discharge: String = "",
    val note: String = ""
)

@Entity
data class SpecialSpoonEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val volumeMl: Double,
    val isHeaped: Boolean = false
)

@Entity(indices = [Index("date")])
data class WalkingSessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val date: String,
    val distanceKm: Double,
    val durationMinutes: Double,
    val elevationGainMeters: Double = 0.0,
    val steps: Int = 0,
    val averageSpeedKmh: Double,
    val weightKg: Double,
    val caloriesBurned: Double
)

@Entity(indices = [Index("date")])
data class WeightEntryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val date: String,
    val weightKg: Double,
    val note: String = ""
)

@Entity
data class MedicationEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val dosage: String,
    val frequency: String,
    val scheduledTimes: String = "",
    val isActive: Boolean = true
)

@Entity(
    indices = [Index("date"), Index("medicationId")],
    foreignKeys = [ForeignKey(
        entity = MedicationEntity::class,
        parentColumns = ["id"],
        childColumns = ["medicationId"],
        onDelete = ForeignKey.CASCADE
    )]
)
data class MedicationIntakeEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val medicationId: Long,
    val medicationName: String,
    val date: String,
    val taken: Boolean = false,
    val takenAtEpochMillis: Long? = null
)

@Entity(indices = [Index("date"), Index("testName")])
data class BloodTestEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val testName: String,
    val value: Double,
    val unit: String,
    val referenceMin: Double,
    val referenceMax: Double,
    val date: String,
    val note: String = "",
    @ColumnInfo(defaultValue = "0") val timeEpochMillis: Long = 0L
)

@Entity
data class RecipeEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val servings: Double = 1.0,
    val caloriesPerServing: Double = 0.0,
    val proteinPerServing: Double = 0.0,
    val carbsPerServing: Double = 0.0,
    val fatPerServing: Double = 0.0,
    @ColumnInfo(defaultValue = "0.0") val fiberPerServing: Double = 0.0,
    @ColumnInfo(defaultValue = "0.0") val totalWeightGrams: Double = 0.0
)

@Entity(
    indices = [Index("recipeId"), Index("foodId")],
    foreignKeys = [
        ForeignKey(
            entity = RecipeEntity::class,
            parentColumns = ["id"],
            childColumns = ["recipeId"],
            onDelete = ForeignKey.CASCADE
        ),
        ForeignKey(
            entity = FoodEntity::class,
            parentColumns = ["id"],
            childColumns = ["foodId"],
            onDelete = ForeignKey.CASCADE
        )
    ]
)
data class RecipeIngredientEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val recipeId: Long,
    val foodId: Long,
    val quantityGrams: Double
)

@Entity
data class ShoppingItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val isChecked: Boolean = false,
    val isRecurring: Boolean = false
)

@Entity(indices = [Index("updatedAtEpochMillis")])
data class NoteEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val text: String,
    val updatedAtEpochMillis: Long = System.currentTimeMillis()
)

@Entity
data class UserProfileEntity(
    @PrimaryKey val id: Int = 1,
    @ColumnInfo(defaultValue = "''") val displayName: String = "",
    @ColumnInfo(defaultValue = "NULL") val dateOfBirth: String? = null,
    val age: Int = 0,
    val sex: String = "female",
    val heightCm: Double = 165.0,
    val weightKg: Double = 70.0,
    val targetWeightKg: Double = 65.0,
    val activityLevel: String = "moderate",
    val calorieLimit: Int = 1800,
    val sustainablePlan: Boolean = true,
    @ColumnInfo(defaultValue = "'F'") val biologicalSelection: String = "F",
    @ColumnInfo(defaultValue = "0")
    val isTrans: Boolean = false,
    @ColumnInfo(defaultValue = "0")
    val isOnHormones: Boolean = false,
    @ColumnInfo(defaultValue = "''")
    val hormoneRegimenList: String = "",
    @ColumnInfo(defaultValue = "''")
    val hormoneDosage: String = "",
    @ColumnInfo(defaultValue = "''")
    val hormoneType: String = "",
    val hormoneStartDate: String? = null,
    @ColumnInfo(defaultValue = "0")
    val monthsAtTargetHormone: Int = 0,
    @ColumnInfo(defaultValue = "0")
    val hormoneLevelsAtTarget: Boolean = false,
    @ColumnInfo(defaultValue = "'condition'")
    val intersexProfileType: String = "condition",
    @ColumnInfo(defaultValue = "''")
    val intersexCondition: String = "",
    @ColumnInfo(defaultValue = "''")
    val customIntersexCondition: String = "",
    @ColumnInfo(defaultValue = "'XX'")
    val chromosomes: String = "XX",
    val estradiolPgMl: Double? = null,
    val testosteroneNgDl: Double? = null,
    val bodyFatPercent: Double? = null,
    @ColumnInfo(defaultValue = "0") val menstrualCycleActive: Boolean = false,
    @ColumnInfo(defaultValue = "0") val cycleTrackingEnabled: Boolean = false,
    @ColumnInfo(defaultValue = "1")
    val onboardingComplete: Boolean = false
)
