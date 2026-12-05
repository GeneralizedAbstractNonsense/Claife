package com.claife.data

import android.content.Context
import androidx.room.Database
import androidx.room.migration.Migration
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        FoodEntity::class, DailyLogEntity::class, SpecialSpoonEntity::class,
        WalkingSessionEntity::class, WeightEntryEntity::class, MedicationEntity::class,
        MedicationIntakeEntity::class, BloodTestEntity::class, RecipeEntity::class,
        RecipeIngredientEntity::class, ShoppingItemEntity::class, NoteEntity::class,
        UserProfileEntity::class
    ],
    version = 3,
    exportSchema = true
)
abstract class ClaifeDatabase : RoomDatabase() {
    abstract fun claifeDao(): ClaifeDao

    companion object {
        @Volatile private var instance: ClaifeDatabase? = null

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(database: SupportSQLiteDatabase) {
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN displayName TEXT NOT NULL DEFAULT ''")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN biologicalSelection TEXT NOT NULL DEFAULT 'F'")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN isTrans INTEGER NOT NULL DEFAULT 0")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN isOnHormones INTEGER NOT NULL DEFAULT 0")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN hormoneRegimenList TEXT NOT NULL DEFAULT ''")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN hormoneDosage TEXT NOT NULL DEFAULT ''")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN hormoneType TEXT NOT NULL DEFAULT ''")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN hormoneStartDate TEXT")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN monthsAtTargetHormone INTEGER NOT NULL DEFAULT 0")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN hormoneLevelsAtTarget INTEGER NOT NULL DEFAULT 0")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN intersexProfileType TEXT NOT NULL DEFAULT 'condition'")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN intersexCondition TEXT NOT NULL DEFAULT ''")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN customIntersexCondition TEXT NOT NULL DEFAULT ''")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN chromosomes TEXT NOT NULL DEFAULT 'XX'")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN estradiolPgMl REAL")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN testosteroneNgDl REAL")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN bodyFatPercent REAL")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN menstrualCycleActive INTEGER NOT NULL DEFAULT 0")
            }
        }

        private val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(database: SupportSQLiteDatabase) {
                database.execSQL("ALTER TABLE RecipeEntity ADD COLUMN totalWeightGrams REAL NOT NULL DEFAULT 0.0")
                database.execSQL("ALTER TABLE RecipeEntity ADD COLUMN fiberPerServing REAL NOT NULL DEFAULT 0.0")
                database.execSQL("ALTER TABLE BloodTestEntity ADD COLUMN timeEpochMillis INTEGER NOT NULL DEFAULT 0")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN onboardingComplete INTEGER NOT NULL DEFAULT 1")
            }
        }

        fun getInstance(context: Context): ClaifeDatabase =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    ClaifeDatabase::class.java,
                    "claife.db"
                ).addMigrations(MIGRATION_1_2, MIGRATION_2_3).build().also { instance = it }
            }
    }
}
