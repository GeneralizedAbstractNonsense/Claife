package com.claife.data

import android.content.Context
import androidx.room.Database
import androidx.room.migration.Migration
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        FoodEntity::class, DailyLogEntity::class, CycleEntryEntity::class, SpecialSpoonEntity::class,
        WalkingSessionEntity::class, WeightEntryEntity::class, MedicationEntity::class,
        MedicationIntakeEntity::class, BloodTestEntity::class, RecipeEntity::class,
        RecipeIngredientEntity::class, ShoppingItemEntity::class, NoteEntity::class,
        UserProfileEntity::class
    ],
    version = 6,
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

        private val MIGRATION_3_4 = object : Migration(3, 4) {
            override fun migrate(database: SupportSQLiteDatabase) {
                database.execSQL("ALTER TABLE DailyLogEntity ADD COLUMN mealStartTime TEXT DEFAULT NULL")
                database.execSQL("ALTER TABLE DailyLogEntity ADD COLUMN mealEndTime TEXT DEFAULT NULL")
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN cycleTrackingEnabled INTEGER NOT NULL DEFAULT 0")
                database.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `CycleEntryEntity` (
                        `id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        `date` TEXT NOT NULL,
                        `flowLevel` TEXT NOT NULL,
                        `periodStarted` INTEGER NOT NULL,
                        `periodEnded` INTEGER NOT NULL,
                        `painLevel` INTEGER NOT NULL,
                        `symptoms` TEXT NOT NULL,
                        `mood` TEXT NOT NULL,
                        `discharge` TEXT NOT NULL,
                        `note` TEXT NOT NULL
                    )
                    """.trimIndent()
                )
                database.execSQL("CREATE UNIQUE INDEX IF NOT EXISTS `index_CycleEntryEntity_date` ON `CycleEntryEntity` (`date`)")
            }
        }

        private val MIGRATION_4_5 = object : Migration(4, 5) {
            override fun migrate(database: SupportSQLiteDatabase) {
                database.execSQL("ALTER TABLE UserProfileEntity ADD COLUMN dateOfBirth TEXT DEFAULT NULL")
            }
        }

        private val MIGRATION_5_6 = object : Migration(5, 6) {
            override fun migrate(database: SupportSQLiteDatabase) {
                database.execSQL("ALTER TABLE FoodEntity ADD COLUMN servingGrams REAL NOT NULL DEFAULT 100.0")
                database.execSQL("ALTER TABLE DailyLogEntity ADD COLUMN recipeGroupId TEXT DEFAULT NULL")
                database.execSQL("ALTER TABLE DailyLogEntity ADD COLUMN recipeName TEXT DEFAULT NULL")
            }
        }

        fun getInstance(context: Context): ClaifeDatabase =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    ClaifeDatabase::class.java,
                    "claife.db"
                ).addMigrations(MIGRATION_1_2, MIGRATION_2_3, MIGRATION_3_4, MIGRATION_4_5, MIGRATION_5_6).build().also { instance = it }
            }
    }
}
