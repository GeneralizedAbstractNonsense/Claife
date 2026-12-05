package com.claife.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        FoodEntity::class, DailyLogEntity::class, SpecialSpoonEntity::class,
        WalkingSessionEntity::class, WeightEntryEntity::class, MedicationEntity::class,
        MedicationIntakeEntity::class, BloodTestEntity::class, RecipeEntity::class,
        RecipeIngredientEntity::class, ShoppingItemEntity::class, NoteEntity::class,
        UserProfileEntity::class
    ],
    version = 1,
    exportSchema = true
)
abstract class ClaifeDatabase : RoomDatabase() {
    abstract fun claifeDao(): ClaifeDao

    companion object {
        @Volatile private var instance: ClaifeDatabase? = null

        fun getInstance(context: Context): ClaifeDatabase =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    ClaifeDatabase::class.java,
                    "claife.db"
                ).build().also { instance = it }
            }
    }
}
