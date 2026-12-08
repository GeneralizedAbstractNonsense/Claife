package com.claife.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ClaifeDao {
    @Query("SELECT * FROM FoodEntity ORDER BY name")
    fun observeFoods(): Flow<List<FoodEntity>>

    @Query("SELECT * FROM FoodEntity WHERE name LIKE '%' || :query || '%' ORDER BY name")
    fun searchFoods(query: String): Flow<List<FoodEntity>>

    @Insert
    suspend fun addFood(food: FoodEntity): Long

    @Query("SELECT * FROM FoodEntity WHERE id = :id LIMIT 1")
    suspend fun getFood(id: Long): FoodEntity?

    @Query("SELECT * FROM FoodEntity ORDER BY name")
    suspend fun foodsForExport(): List<FoodEntity>

    @Query("SELECT * FROM FoodEntity WHERE barcode = :barcode LIMIT 1")
    suspend fun findFoodByBarcode(barcode: String): FoodEntity?

    @Query("SELECT * FROM DailyLogEntity WHERE date = :date ORDER BY timeEpochMillis")
    fun observeDailyLogs(date: String): Flow<List<DailyLogEntity>>

    @Query("SELECT * FROM DailyLogEntity WHERE date BETWEEN :fromDate AND :toDate ORDER BY date, timeEpochMillis")
    fun observeDailyLogsBetween(fromDate: String, toDate: String): Flow<List<DailyLogEntity>>

    @Query("SELECT * FROM DailyLogEntity ORDER BY date, timeEpochMillis")
    suspend fun allDailyLogs(): List<DailyLogEntity>

    @Insert
    suspend fun addDailyLog(log: DailyLogEntity): Long

    @Query("SELECT * FROM CycleEntryEntity ORDER BY date DESC")
    fun observeCycleEntries(): Flow<List<CycleEntryEntity>>

    @Query("SELECT * FROM CycleEntryEntity ORDER BY date DESC")
    suspend fun allCycleEntries(): List<CycleEntryEntity>

    @Query("SELECT * FROM CycleEntryEntity WHERE date = :date LIMIT 1")
    suspend fun cycleEntryForDate(date: String): CycleEntryEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveCycleEntry(entry: CycleEntryEntity)

    @Query("DELETE FROM CycleEntryEntity WHERE date = :date")
    suspend fun deleteCycleEntry(date: String)

    @Query("DELETE FROM DailyLogEntity WHERE id = :id")
    suspend fun deleteDailyLog(id: Long)

    @Query("DELETE FROM DailyLogEntity WHERE date = :date AND meal = :meal")
    suspend fun deleteMealLogs(date: String, meal: String)

    @Query("DELETE FROM DailyLogEntity WHERE recipeGroupId = :groupId")
    suspend fun deleteRecipeLogGroup(groupId: String)

    @Query("UPDATE DailyLogEntity SET mealStartTime = :time WHERE date = :date AND meal = :meal")
    suspend fun updateMealTime(date: String, meal: String, time: String)

    @Query("SELECT * FROM WalkingSessionEntity WHERE date >= :fromDate ORDER BY date DESC")
    fun observeWalkingSince(fromDate: String): Flow<List<WalkingSessionEntity>>

    @Query("SELECT * FROM WalkingSessionEntity WHERE date = :date ORDER BY id")
    fun observeWalkingForDate(date: String): Flow<List<WalkingSessionEntity>>

    @Query("SELECT * FROM WalkingSessionEntity ORDER BY date")
    suspend fun allWalkingSessions(): List<WalkingSessionEntity>

    @Insert
    suspend fun addWalkingSession(session: WalkingSessionEntity)

    @Query("SELECT * FROM WeightEntryEntity ORDER BY date DESC")
    fun observeWeights(): Flow<List<WeightEntryEntity>>

    @Query("SELECT * FROM WeightEntryEntity ORDER BY date")
    suspend fun allWeights(): List<WeightEntryEntity>

    @Insert
    suspend fun addWeight(entry: WeightEntryEntity)

    @Query("SELECT * FROM MedicationEntity WHERE isActive = 1 ORDER BY name")
    fun observeMedications(): Flow<List<MedicationEntity>>

    @Insert
    suspend fun addMedication(medication: MedicationEntity): Long

    @Query("SELECT * FROM MedicationIntakeEntity WHERE date = :date ORDER BY medicationName")
    fun observeMedicationIntakes(date: String): Flow<List<MedicationIntakeEntity>>

    @Query("SELECT * FROM MedicationIntakeEntity ORDER BY date")
    suspend fun allMedicationIntakes(): List<MedicationIntakeEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveMedicationIntake(intake: MedicationIntakeEntity)

    @Query("SELECT * FROM BloodTestEntity ORDER BY date DESC, timeEpochMillis DESC")
    fun observeBloodTests(): Flow<List<BloodTestEntity>>

    @Query("SELECT * FROM BloodTestEntity ORDER BY date, timeEpochMillis")
    suspend fun allBloodTests(): List<BloodTestEntity>

    @Insert
    suspend fun addBloodTest(test: BloodTestEntity)

    @Query("SELECT * FROM RecipeEntity ORDER BY name")
    fun observeRecipes(): Flow<List<RecipeEntity>>

    @Query("SELECT * FROM RecipeEntity ORDER BY name")
    suspend fun recipesForExport(): List<RecipeEntity>

    @Query("SELECT RecipeIngredientEntity.*, FoodEntity.name AS foodName FROM RecipeIngredientEntity INNER JOIN FoodEntity ON RecipeIngredientEntity.foodId = FoodEntity.id WHERE recipeId = :recipeId ORDER BY RecipeIngredientEntity.id")
    fun observeRecipeIngredients(recipeId: Long): Flow<List<RecipeIngredientDetails>>

    @Query("SELECT * FROM RecipeIngredientEntity WHERE recipeId = :recipeId ORDER BY id")
    suspend fun recipeIngredientsForExport(recipeId: Long): List<RecipeIngredientEntity>

    @Insert
    suspend fun addRecipe(recipe: RecipeEntity): Long

    @Insert
    suspend fun addRecipeIngredients(ingredients: List<RecipeIngredientEntity>)

    @Query("SELECT * FROM ShoppingItemEntity ORDER BY isChecked, name")
    fun observeShoppingItems(): Flow<List<ShoppingItemEntity>>

    @Insert
    suspend fun addShoppingItem(item: ShoppingItemEntity): Long

    @Query("UPDATE ShoppingItemEntity SET isChecked = :checked WHERE id = :id")
    suspend fun setShoppingChecked(id: Long, checked: Boolean)

    @Query("DELETE FROM ShoppingItemEntity WHERE id = :id")
    suspend fun deleteShoppingItem(id: Long)

    @Query("SELECT * FROM ShoppingItemEntity WHERE isRecurring = 1")
    suspend fun recurringShoppingItems(): List<ShoppingItemEntity>

    @Query("SELECT * FROM ShoppingItemEntity ORDER BY name")
    suspend fun shoppingItemsForExport(): List<ShoppingItemEntity>

    @Query("SELECT * FROM NoteEntity ORDER BY updatedAtEpochMillis DESC LIMIT 1")
    suspend fun latestNoteForExport(): NoteEntity?

    @Query("SELECT * FROM NoteEntity ORDER BY updatedAtEpochMillis DESC LIMIT 1")
    fun observeLatestNote(): Flow<NoteEntity?>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveNote(note: NoteEntity)

    @Query("SELECT * FROM UserProfileEntity WHERE id = 1")
    fun observeProfile(): Flow<UserProfileEntity?>

    @Query("SELECT * FROM UserProfileEntity WHERE id = 1")
    suspend fun observeProfileOnce(): UserProfileEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveProfile(profile: UserProfileEntity)

    @Query("SELECT * FROM SpecialSpoonEntity ORDER BY volumeMl")
    fun observeSpoons(): Flow<List<SpecialSpoonEntity>>

    @Query("SELECT * FROM SpecialSpoonEntity ORDER BY volumeMl")
    suspend fun observeSpoonsOnce(): List<SpecialSpoonEntity>

    @Insert
    suspend fun addSpoon(spoon: SpecialSpoonEntity)

    @Query("SELECT * FROM DailyLogEntity WHERE date BETWEEN :fromDate AND :toDate ORDER BY date")
    suspend fun logsForExport(fromDate: String, toDate: String): List<DailyLogEntity>

    @Query("SELECT * FROM WalkingSessionEntity WHERE date BETWEEN :fromDate AND :toDate ORDER BY date")
    suspend fun walksForExport(fromDate: String, toDate: String): List<WalkingSessionEntity>

    @Query("SELECT * FROM WeightEntryEntity WHERE date BETWEEN :fromDate AND :toDate ORDER BY date")
    suspend fun weightsForExport(fromDate: String, toDate: String): List<WeightEntryEntity>

    @Query("SELECT * FROM MedicationIntakeEntity WHERE date BETWEEN :fromDate AND :toDate ORDER BY date")
    suspend fun intakesForExport(fromDate: String, toDate: String): List<MedicationIntakeEntity>

    @Query("SELECT * FROM BloodTestEntity WHERE date BETWEEN :fromDate AND :toDate ORDER BY date")
    suspend fun bloodTestsForExport(fromDate: String, toDate: String): List<BloodTestEntity>

    @Query("SELECT * FROM MedicationEntity ORDER BY name")
    suspend fun medicationsForExport(): List<MedicationEntity>
}

data class RecipeIngredientDetails(
    val id: Long,
    val recipeId: Long,
    val foodId: Long,
    val quantityGrams: Double,
    val foodName: String
)
