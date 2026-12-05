package com.claife.ui

import android.Manifest
import android.content.pm.PackageManager
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsWalk
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Restaurant
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.*
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.claife.data.*
import com.claife.domain.HealthCalculations
import com.claife.domain.ClinicalMetabolismCalculator
import com.claife.ui.theme.*
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.launch

private enum class MainTab(val label: String) {
    HOME("Home"), NUTRIENTS("Nutrition"), PROFILE("Profile")
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ClaifeApp(model: ClaifeViewModel) {
    var selectedTab by rememberSaveable { mutableStateOf(MainTab.HOME) }
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = SurfaceLow,
                drawerShape = RoundedCornerShape(topEnd = 28.dp, bottomEnd = 28.dp)
            ) {
                DrawerTools(model)
            }
        }
    ) {
        Scaffold(
            containerColor = OledBlack,
            topBar = {
                TopAppBar(
                    title = { Text("Claife", fontWeight = FontWeight.Bold) },
                    navigationIcon = {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) {
                            Icon(Icons.Default.Menu, contentDescription = "Open menu")
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = OledBlack)
                )
            },
            bottomBar = {
                NavigationBar(containerColor = SurfaceHigh) {
                    MainTab.entries.forEach { tab ->
                        NavigationBarItem(
                            selected = selectedTab == tab,
                            onClick = { selectedTab = tab },
                            icon = {
                                Icon(
                                    when (tab) {
                                        MainTab.HOME -> Icons.Default.Home
                                        MainTab.NUTRIENTS -> Icons.Default.Restaurant
                                        MainTab.PROFILE -> Icons.Default.FavoriteBorder
                                    },
                                    contentDescription = null
                                )
                            },
                            label = { Text(tab.label) }
                        )
                    }
                }
            }
        ) { padding ->
            when (selectedTab) {
                MainTab.HOME -> HomeScreen(model, Modifier.padding(padding))
                MainTab.NUTRIENTS -> NutrientsScreen(model, Modifier.padding(padding))
                MainTab.PROFILE -> ProfileScreen(model, Modifier.padding(padding))
            }
        }
    }
}

@Composable
private fun DrawerTools(model: ClaifeViewModel) {
    val items by model.shoppingItems.collectAsStateWithLifecycle()
    val note by model.latestNote.collectAsStateWithLifecycle()
    var shoppingName by rememberSaveable { mutableStateOf("") }
    var recurring by rememberSaveable { mutableStateOf(false) }
    var noteText by rememberSaveable { mutableStateOf("") }
    LaunchedEffect(note?.id, note?.text) { noteText = note?.text.orEmpty() }
    Column(Modifier.fillMaxSize().padding(20.dp)) {
        Text("Quick tools", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(20.dp))
        SectionTitle("Shopping list", Icons.Default.ShoppingCart, MedsAmber)
        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = shoppingName, onValueChange = { shoppingName = it },
                modifier = Modifier.weight(1f), label = { Text("Add an item") },
                singleLine = true, shape = RoundedCornerShape(18.dp)
            )
            IconButton(onClick = { model.addShoppingItem(shoppingName, recurring); shoppingName = "" }) {
                Icon(Icons.Default.Add, contentDescription = "Add")
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = recurring, onCheckedChange = { recurring = it })
            Text("Recurring item")
            Spacer(Modifier.weight(1f))
            TextButton(onClick = {
                items.filter { it.isRecurring }.forEach { model.addShoppingItem(it.name, true) }
            }) { Text("Add recurring again") }
        }
        LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(vertical = 4.dp)) {
            items(items, key = { it.id }) { item ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(item.isChecked, onCheckedChange = { model.toggleShoppingItem(item) })
                    Text(
                        item.name + if (item.isRecurring) "  ·  recurring" else "",
                        modifier = Modifier.weight(1f),
                        color = if (item.isChecked) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface
                    )
                    TextButton(onClick = { model.deleteShoppingItem(item.id) }) { Text("×") }
                }
            }
        }
        SectionTitle("Notes", Icons.Default.FavoriteBorder, RosePrimary)
        OutlinedTextField(
            value = noteText, onValueChange = { noteText = it },
            modifier = Modifier.fillMaxWidth().height(125.dp),
            label = { Text("Symptoms, meal ideas, reminders…") },
            shape = RoundedCornerShape(18.dp)
        )
        Button(
            onClick = { model.saveNote(noteText) },
            modifier = Modifier.align(Alignment.End).padding(top = 8.dp)
        ) { Text("Save note") }
    }
}

@Composable
private fun HomeScreen(model: ClaifeViewModel, modifier: Modifier = Modifier) {
    val logs by model.logs.collectAsStateWithLifecycle()
    val foods by model.foods.collectAsStateWithLifecycle()
    val walks by model.walks.collectAsStateWithLifecycle()
    val medications by model.medications.collectAsStateWithLifecycle()
    val intakes by model.medicationIntakes.collectAsStateWithLifecycle()
    val profile by model.profile.collectAsStateWithLifecycle()
    val energy by model.energySummary.collectAsStateWithLifecycle()
    var foodQuery by rememberSaveable { mutableStateOf("") }
    var mealDialog by remember { mutableStateOf<FoodEntity?>(null) }
    var walkDialog by remember { mutableStateOf(false) }
    var scannerOpen by remember { mutableStateOf(false) }
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val cameraPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            scannerOpen = true
        } else {
            Toast.makeText(context, "Camera access is required to scan a food barcode.", Toast.LENGTH_LONG).show()
        }
    }
    val matchingFoods = remember(foods, foodQuery) {
        foods.filter { it.name.contains(foodQuery.trim(), ignoreCase = true) }
    }
    val displayName = profile?.displayName?.takeIf { it.isNotBlank() } ?: "there"
    val intakeCalories = logs.sumOf { it.calories }
    val burned = walks.filter { it.date == model.today }.sumOf { it.caloriesBurned }
    val goal = HealthCalculations.calorieGoal(profile ?: UserProfileEntity(), energy)
    val remaining = (goal - intakeCalories + burned).toInt()

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text(LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE, MMMM d", java.util.Locale.ENGLISH)), color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            Text("Your day, $displayName", style = MaterialTheme.typography.titleMedium, color = RosePrimary)
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(20.dp)) {
                    Text("Today's balance", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(14.dp))
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text("$remaining", style = MaterialTheme.typography.displaySmall, color = RosePrimary, fontWeight = FontWeight.Bold)
                        Text(" kcal remaining", modifier = Modifier.padding(start = 8.dp, bottom = 7.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    LinearProgressIndicator(
                        progress = { (intakeCalories / goal.coerceAtLeast(1)).toFloat().coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth().height(8.dp),
                        color = RosePrimary,
                        trackColor = SurfaceHighest
                    )
                    Spacer(Modifier.height(12.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Metric("Consumed", "${intakeCalories.toInt()} kcal", RosePrimary)
                        Metric("Burned", "${burned.toInt()} kcal", ActivityTeal)
                        Metric("Goal", "$goal kcal", MaterialTheme.colorScheme.onSurface)
                    }
                }
            }
        }
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                SectionTitle("Food diary", Icons.Default.Restaurant, RosePrimary, Modifier.weight(1f))
                TextButton(onClick = { walkDialog = true }) {
                    Icon(Icons.AutoMirrored.Filled.DirectionsWalk, contentDescription = null, tint = ActivityTeal)
                    Text("Walk", color = ActivityTeal)
                }
            }
            if (logs.isEmpty()) {
                Text("Search your food library below, or create a food in Nutrition.", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(8.dp))
            }
            logs.groupBy { it.meal }.forEach { (meal, mealLogs) ->
                Text(meal, color = RosePrimary, style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(start = 8.dp, top = 6.dp))
                mealLogs.forEach { log ->
                    SurfaceCard {
                        Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text(log.foodName, fontWeight = FontWeight.Medium)
                                Text("${log.quantityGrams.toInt()} g · ${log.calories.toInt()} kcal", color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            TextButton(onClick = { model.deleteLog(log.id) }) { Text("Rimuovi", color = ClinicalError) }
                        }
                    }
                }
            }
        }
        item {
            SectionTitle("Add a saved food", Icons.Default.Add, RosePrimary)
            OutlinedTextField(
                value = foodQuery,
                onValueChange = { foodQuery = it },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Search foods") },
                singleLine = true,
                shape = RoundedCornerShape(18.dp)
            )
            Spacer(Modifier.height(8.dp))
            OutlinedButton(
                onClick = {
                    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        scannerOpen = true
                    } else {
                        cameraPermission.launch(Manifest.permission.CAMERA)
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) { Text("Scan package barcode") }
            if (foods.isEmpty()) {
                Text("Create your first food in Nutrition.", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(8.dp))
            } else {
                matchingFoods.take(12).forEach { food ->
                    SurfaceCard {
                        Row(
                            Modifier.fillMaxWidth().clickable { mealDialog = food }.padding(horizontal = 16.dp, vertical = 13.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(food.name)
                                Text("${food.caloriesPer100g.toInt()} kcal / 100 g", color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Icon(Icons.Default.Add, contentDescription = "Registra", tint = RosePrimary)
                        }
                    }
                }
            }
        }
        item {
            SectionTitle("Medication and supplements", Icons.Default.FavoriteBorder, PillPink)
            if (medications.isEmpty()) Text("No medication scheduled. Add one in Profile.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            medications.forEach { medication ->
                val taken = intakes.any { it.medicationId == medication.id && it.taken }
                SurfaceCard {
                    Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = taken, onCheckedChange = { model.toggleMedication(medication) })
                        Column {
                            Text(medication.name, color = PillPink)
                            Text("${medication.dosage} · ${medication.frequency}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }
    mealDialog?.let { food ->
        EntryDialog(
            title = "Log ${food.name}",
            fields = listOf(
                "Amount" to "100",
                "Unit (g, ml, level teaspoon, heaped teaspoon, level tablespoon, heaped tablespoon, ladle)" to "g",
                "Meal (Breakfast/Lunch/Dinner/Snack)" to "Lunch"
            ),
            onSave = { values ->
                val amount = values[0].toDoubleOrNull() ?: 0.0
                val spoonMl = when (values[1].trim().lowercase()) {
                    "ml" -> 1.0
                    "level teaspoon" -> 5.0
                    "heaped teaspoon" -> 7.5
                    "level tablespoon" -> 15.0
                    "heaped tablespoon" -> 22.5
                    "ladle" -> 100.0
                    else -> 0.0
                }
                val grams = if (spoonMl > 0) amount * spoonMl * food.densityGramsPerMl else amount
                model.logFood(food, grams, values[2].ifBlank { "Snack" })
                mealDialog = null
            },
            onDismiss = { mealDialog = null }
        )
    }
    if (walkDialog) {
        EntryDialog(
            title = "Log a walk",
            fields = listOf("Distance (km)" to "", "Duration (minutes)" to "", "Elevation gain (m)" to "0", "Steps (optional)" to "0"),
            onSave = { v ->
                val distance = v[0].toDoubleOrNull()
                val duration = v[1].toDoubleOrNull()
                if (distance != null && duration != null) model.addWalk(distance, duration, v[2].toDoubleOrNull() ?: 0.0, v[3].toIntOrNull() ?: 0)
                walkDialog = false
            },
            onDismiss = { walkDialog = false }
        )
    }
    if (scannerOpen) {
        BarcodeScannerDialog(
            onBarcode = { barcode ->
                scannerOpen = false
                scope.launch {
                    try {
                        val found = model.importBarcode(barcode)
                        if (found != null) {
                            mealDialog = found
                        } else {
                            Toast.makeText(context, "Food not found. Add it manually in Nutrition.", Toast.LENGTH_LONG).show()
                        }
                    } catch (error: java.io.IOException) {
                        Toast.makeText(context, "Online food lookup is unavailable. Try again online or add it manually.", Toast.LENGTH_LONG).show()
                    }
                }
            },
            onCameraError = { message -> Toast.makeText(context, message, Toast.LENGTH_SHORT).show() },
            onDismiss = { scannerOpen = false }
        )
    }
}

@Composable
private fun NutrientsScreen(model: ClaifeViewModel, modifier: Modifier = Modifier) {
    val logs by model.logs.collectAsStateWithLifecycle()
    val foods by model.foods.collectAsStateWithLifecycle()
    val recipes by model.recipes.collectAsStateWithLifecycle()
    val profile by model.profile.collectAsStateWithLifecycle()
    val energy by model.energySummary.collectAsStateWithLifecycle()
    val user = profile ?: UserProfileEntity()
    val dailyGoal = HealthCalculations.calorieGoal(user, energy).toDouble()
    val proteinReference = user.weightKg.coerceAtLeast(1.0) * 1.2
    val carbsReference = (dailyGoal * 0.5 / 4.0).coerceAtLeast(1.0)
    val fatReference = (dailyGoal * 0.3 / 9.0).coerceAtLeast(1.0)
    var foodDialog by remember { mutableStateOf(false) }
    var recipeDialog by remember { mutableStateOf(false) }
    var scannerOpen by remember { mutableStateOf(false) }
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val cameraPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            scannerOpen = true
        } else {
            Toast.makeText(context, "Camera access is required to scan a food barcode.", Toast.LENGTH_LONG).show()
        }
    }
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Text("${user.displayName.ifBlank { "Your" }}'s nutrients today", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    NutrientLine("Protein", logs.sumOf { it.proteinGrams }, proteinReference, ProteinBlue)
                    NutrientLine("Carbohydrates", logs.sumOf { it.carbsGrams }, carbsReference, CarbsPurple)
                    NutrientLine("Fat", logs.sumOf { it.fatGrams }, fatReference, FatsOrange)
                    NutrientLine("Fibre", logs.sumOf { it.fiberGrams }, 25.0, FiberGreen)
                    Metric("Iron reference", "${ClinicalMetabolismCalculator.calculate(user).ironTargetMg} mg/day", MedsAmber)
                    Text("Indicative estimates only. Macro references use body weight and your calorie goal; iron uses the cycle setting in your biological profile. Not medical advice.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        item {
            SectionTitle("Food library", Icons.Default.Restaurant, ProteinBlue)
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { foodDialog = true }, modifier = Modifier.fillMaxWidth()) { Icon(Icons.Default.Add, null); Text(" Create food") }
                OutlinedButton(onClick = {
                    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        scannerOpen = true
                    } else {
                        cameraPermission.launch(Manifest.permission.CAMERA)
                    }
                }, modifier = Modifier.fillMaxWidth()) { Text("Scan QR / barcode") }
            }
        }
        items(foods, key = { "food-${it.id}" }) { food ->
            SurfaceCard {
                Column(Modifier.padding(16.dp)) {
                    Text(food.name, fontWeight = FontWeight.SemiBold)
                    Text("${food.caloriesPer100g.toInt()} kcal · P ${food.proteinPer100g} g · C ${food.carbsPer100g} g · G ${food.fatPer100g} g / 100 g", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (food.densityGramsPerMl != 1.0) Text("Density ${food.densityGramsPerMl} g/ml · spoon measures", color = MedsAmber, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        item {
            SectionTitle("Recipes", Icons.Default.Restaurant, CarbsPurple)
            Button(onClick = { recipeDialog = true }) { Icon(Icons.Default.Add, null); Text(" Create recipe") }
        }
        items(recipes, key = { "recipe-${it.id}" }) { recipe ->
            SurfaceCard {
                Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(recipe.name, fontWeight = FontWeight.SemiBold)
                        Text("${recipe.caloriesPerServing.toInt()} kcal / serving", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    TextButton(onClick = { model.logRecipe(recipe, "Lunch") }) { Text("Add") }
                }
            }
        }
    }
    if (foodDialog) EntryDialog(
        title = "New food",
        fields = listOf("Name" to "", "kcal per 100 g" to "", "Protein (g)" to "0", "Carbohydrates (g)" to "0", "Fat (g)" to "0", "Fibre (g)" to "0", "Density (g/ml)" to "1"),
        onSave = { v ->
            model.addFood(
                v[0], v[1].toDoubleOrNull() ?: 0.0, v[2].toDoubleOrNull() ?: 0.0,
                v[3].toDoubleOrNull() ?: 0.0, v[4].toDoubleOrNull() ?: 0.0,
                v[5].toDoubleOrNull() ?: 0.0, v[6].toDoubleOrNull() ?: 1.0
            )
            foodDialog = false
        },
        onDismiss = { foodDialog = false }
    )
    if (recipeDialog) EntryDialog(
        title = "New recipe (per serving)",
        fields = listOf("Name" to "", "kcal" to "", "Protein (g)" to "0", "Carbohydrates (g)" to "0", "Fat (g)" to "0"),
        onSave = { v ->
            model.addRecipe(v[0], v[1].toDoubleOrNull() ?: 0.0, v[2].toDoubleOrNull() ?: 0.0, v[3].toDoubleOrNull() ?: 0.0, v[4].toDoubleOrNull() ?: 0.0)
            recipeDialog = false
        },
        onDismiss = { recipeDialog = false }
    )
    if (scannerOpen) {
        BarcodeScannerDialog(
            onBarcode = { barcode ->
                scannerOpen = false
                scope.launch {
                    try {
                        val found = model.importBarcode(barcode)
                        Toast.makeText(
                            context,
                            if (found == null) "Food not found. You can add it manually." else "${found.name} saved to your local food library.",
                            Toast.LENGTH_LONG
                        ).show()
                    } catch (error: java.io.IOException) {
                        Toast.makeText(context, "Online food lookup is unavailable. You can add it manually.", Toast.LENGTH_LONG).show()
                    }
                }
            },
            onCameraError = { message -> Toast.makeText(context, message, Toast.LENGTH_SHORT).show() },
            onDismiss = { scannerOpen = false }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ProfileScreen(model: ClaifeViewModel, modifier: Modifier = Modifier) {
    val profile by model.profile.collectAsStateWithLifecycle()
    val energy by model.energySummary.collectAsStateWithLifecycle()
    val weights by model.weights.collectAsStateWithLifecycle()
    val meds by model.medications.collectAsStateWithLifecycle()
    val tests by model.bloodTests.collectAsStateWithLifecycle()
    var periodDays by rememberSaveable { mutableIntStateOf(7) }
    var showPeriodMenu by remember { mutableStateOf(false) }
    val user = profile ?: UserProfileEntity()
    var profileDialog by remember { mutableStateOf(false) }
    var weightDialog by remember { mutableStateOf(false) }
    var medicationDialog by remember { mutableStateOf(false) }
    var testDialog by remember { mutableStateOf(false) }
    val goal = HealthCalculations.calorieGoal(user, energy)
    val clinical = ClinicalMetabolismCalculator.calculate(user)
    val owner = user.displayName.trim().ifBlank { "Your" }
    val possessive = if (owner == "Your") owner else "$owner's"
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Text("$possessive profile & health", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(18.dp)) {
                    Text("${user.weightKg} kg → ${user.targetWeightKg} kg", style = MaterialTheme.typography.titleLarge, color = ActivityTeal)
                    Text("$possessive BMR ${energy.bmr} kcal · TDEE ${energy.tdee} kcal", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Activity ${energy.activityLabel} · daily goal $goal kcal", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Based on your profile and walks logged in the last 7 days.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row {
                        TextButton(onClick = { profileDialog = true }) { Text("Edit profile") }
                        TextButton(onClick = { weightDialog = true }) { Text("Log weight") }
                    }
                }
            }
        }
        item {
            BiologicalHormoneProfileCard(user, model::saveProfile)
        }
        item {
            if (weights.isNotEmpty()) {
                SurfaceCard {
                    Column(Modifier.padding(16.dp)) {
                        Text("$possessive weight history", style = MaterialTheme.typography.titleMedium)
                        WeightChart(weights.take(30).reversed().map { it.weightKg }, user.targetWeightKg)
                    }
                }
            }
        }
        item {
            SectionTitle("Medication and supplements", Icons.Default.FavoriteBorder, PillPink)
            Button(onClick = { medicationDialog = true }) { Icon(Icons.Default.Add, null); Text(" Add medication or supplement") }
        }
        items(meds, key = { "med-${it.id}" }) { medication ->
            SurfaceCard {
                Column(Modifier.padding(16.dp)) {
                    Text(medication.name, color = PillPink, fontWeight = FontWeight.SemiBold)
                    Text("${medication.dosage} · ${medication.frequency}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        item {
            SectionTitle("Blood tests", Icons.Default.FavoriteBorder, ClinicalNormal)
            Text(
                "Reference profile: ${clinical.referenceProfile}. Use the interval printed by your laboratory; saved intervals are not replaced.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Button(onClick = { testDialog = true }) { Icon(Icons.Default.Add, null); Text(" Add result") }
        }
        items(tests, key = { "test-${it.id}" }) { test ->
            val normal = test.value in test.referenceMin..test.referenceMax
            SurfaceCard(color = if (normal) SurfaceLow else Color(0xFF3F121D)) {
                Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text(test.testName, fontWeight = FontWeight.SemiBold)
                        Text("Lab range ${test.referenceMin}–${test.referenceMax} ${test.unit}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text("${test.value} ${test.unit}", color = if (normal) ClinicalNormal else ClinicalError, fontWeight = FontWeight.Bold)
                }
            }
        }
        item {
            SectionTitle("Export data", Icons.Default.Add, RosePrimary)
            Text("Export your diary, activity, weight, therapies, clinical profile and reports.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Box {
                    TextButton(onClick = { showPeriodMenu = true }) { Text("Period: ${exportPeriodLabel(periodDays)}") }
                    DropdownMenu(expanded = showPeriodMenu, onDismissRequest = { showPeriodMenu = false }) {
                        listOf(7 to "Weekly", 14 to "Biweekly", 30 to "Monthly", 60 to "Bimonthly", 90 to "Quarterly", 180 to "Half-yearly", 365 to "Yearly").forEach { (days, label) ->
                            DropdownMenuItem(text = { Text(label) }, onClick = { periodDays = days; showPeriodMenu = false })
                        }
                    }
                }
                TextButton(onClick = { model.exportJson(periodDays.toLong()) }) { Text("Export JSON") }
                TextButton(onClick = { model.exportPdf(periodDays.toLong()) }) { Text("Export PDF") }
            }
            Text("Selected range: ${LocalDate.now().minusDays(periodDays - 1L)} – ${LocalDate.now()}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
    if (profileDialog) EntryDialog(
        title = "Personal details and goals",
        fields = listOf(
            "Your name" to user.displayName, "Age" to user.age.toString(),
            "Height (cm)" to user.heightCm.toString(), "Weight (kg)" to user.weightKg.toString(),
            "Target weight (kg)" to user.targetWeightKg.toString(), "Manual calorie limit" to user.calorieLimit.toString(),
            "Plan (sustainable/manual)" to if (user.sustainablePlan) "sustainable" else "manual"
        ),
        onSave = { v ->
            model.saveProfile(
                user.copy(
                    displayName = v[0].trim(), age = v[1].toIntOrNull() ?: user.age,
                    heightCm = v[2].toDoubleOrNull() ?: user.heightCm, weightKg = v[3].toDoubleOrNull() ?: user.weightKg,
                    targetWeightKg = v[4].toDoubleOrNull() ?: user.targetWeightKg, calorieLimit = v[5].toIntOrNull() ?: user.calorieLimit,
                    sustainablePlan = v.getOrNull(6)?.equals("sustainable", true) ?: user.sustainablePlan
                )
            )
            profileDialog = false
        },
        onDismiss = { profileDialog = false }
    )
    if (weightDialog) EntryDialog(
        title = "Log weight",
        fields = listOf("Weight (kg)" to user.weightKg.toString()),
        onSave = { v -> v[0].toDoubleOrNull()?.let(model::addWeight); weightDialog = false },
        onDismiss = { weightDialog = false }
    )
    if (medicationDialog) EntryDialog(
        title = "New medication reminder",
        fields = listOf("Name" to "", "Dosage" to "", "Frequency" to "Daily"),
        onSave = { v -> model.addMedication(v[0], v[1], v[2]); medicationDialog = false },
        onDismiss = { medicationDialog = false }
    )
    if (testDialog) EntryDialog(
        title = "Blood test result",
        fields = listOf("Test name" to "", "Value" to "", "Unit" to "", "Lab range min" to "", "Lab range max" to ""),
        onSave = { v ->
            val value = v[1].toDoubleOrNull(); val min = v[3].toDoubleOrNull(); val max = v[4].toDoubleOrNull()
            if (value != null && min != null && max != null) model.addBloodTest(v[0], value, v[2], min, max)
            testDialog = false
        },
        onDismiss = { testDialog = false }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BiologicalHormoneProfileCard(
    user: UserProfileEntity,
    onSave: (UserProfileEntity) -> Unit
) {
    val context = LocalContext.current
    val conditions = listOf(
        "turner" to "Turner syndrome (45,X)",
        "klinefelter" to "Klinefelter syndrome (47,XXY)",
        "cais" to "Complete androgen insensitivity (CAIS)",
        "pais" to "Partial androgen insensitivity (PAIS)",
        "cah" to "Congenital adrenal hyperplasia (CAH)",
        "other" to "Other variation"
    )
    var conditionMenu by remember { mutableStateOf(false) }
    var hormoneTypeMenu by remember { mutableStateOf(false) }
    var regimen by rememberSaveable(user.hormoneRegimenList) { mutableStateOf(user.hormoneRegimenList) }
    var dosage by rememberSaveable(user.hormoneType, user.hormoneStartDate) { mutableStateOf(user.hormoneDosage) }
    var startDate by rememberSaveable(user.hormoneStartDate) { mutableStateOf(user.hormoneStartDate.orEmpty()) }
    var monthsAtTarget by rememberSaveable(user.monthsAtTargetHormone) { mutableStateOf(user.monthsAtTargetHormone.toString()) }
    var estradiol by rememberSaveable(user.estradiolPgMl) { mutableStateOf(user.estradiolPgMl?.toString().orEmpty()) }
    var testosterone by rememberSaveable(user.testosteroneNgDl) { mutableStateOf(user.testosteroneNgDl?.toString().orEmpty()) }
    var bodyFat by rememberSaveable(user.bodyFatPercent) { mutableStateOf(user.bodyFatPercent?.toString().orEmpty()) }
    var customCondition by rememberSaveable(user.customIntersexCondition) { mutableStateOf(user.customIntersexCondition) }
    val defaultHormoneType = when (user.biologicalSelection) {
        "F" -> "estrogen"
        "M" -> "testosterone"
        else -> if (user.chromosomes == "XY") "testosterone" else "estrogen"
    }
    val hormoneType = user.hormoneType.ifBlank { defaultHormoneType }
    val hormoneTypeLabel = when (hormoneType) {
        "estrogen" -> "Estrogen"
        "testosterone" -> "Testosterone"
        else -> "Other / mixed"
    }
    val clinical = ClinicalMetabolismCalculator.calculate(user)

    SurfaceCard(color = SurfaceMid) {
        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Biological & hormonal profile", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Text(
                "Choose the profile used for an energy estimate. This is a modelling option, not a diagnosis.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text("Biological profile", style = MaterialTheme.typography.labelLarge)
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                listOf("M", "F", "N").forEachIndexed { index, selection ->
                    SegmentedButton(
                        selected = user.biologicalSelection == selection,
                        onClick = {
                            onSave(user.copy(
                                biologicalSelection = selection,
                                isTrans = false,
                                isOnHormones = false
                            ))
                        },
                        shape = SegmentedButtonDefaults.itemShape(index, 3),
                        label = { Text(selection) }
                    )
                }
            }

            AnimatedVisibility(visible = user.biologicalSelection != "N") {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    SwitchSetting(
                        title = "Trans",
                        checked = user.isTrans,
                        onCheckedChange = { onSave(user.copy(isTrans = it, isOnHormones = false)) }
                    )
                    AnimatedVisibility(visible = user.isTrans) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            SwitchSetting(
                                title = "Hormone therapy (GAHT / HRT)",
                                checked = user.isOnHormones,
                                onCheckedChange = { onSave(user.copy(isOnHormones = it)) }
                            )
                        }
                    }
                }
            }

            AnimatedVisibility(visible = user.biologicalSelection == "N") {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Profile type", style = MaterialTheme.typography.labelLarge)
                    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                        listOf("condition" to "Variation", "chromosomes" to "Chromosomes").forEachIndexed { index, item ->
                            SegmentedButton(
                                selected = user.intersexProfileType == item.first,
                                onClick = { onSave(user.copy(intersexProfileType = item.first, isOnHormones = false)) },
                                shape = SegmentedButtonDefaults.itemShape(index, 2),
                                label = { Text(item.second) }
                            )
                        }
                    }
                    if (user.intersexProfileType == "condition") {
                        Box {
                            OutlinedButton(onClick = { conditionMenu = true }, modifier = Modifier.fillMaxWidth()) {
                                Text(conditions.firstOrNull { it.first == user.intersexCondition }?.second ?: "Select a variation")
                            }
                            DropdownMenu(expanded = conditionMenu, onDismissRequest = { conditionMenu = false }) {
                                conditions.forEach { (key, label) ->
                                    DropdownMenuItem(
                                        text = { Text(label) },
                                        onClick = {
                                            onSave(user.copy(intersexCondition = key))
                                            conditionMenu = false
                                        }
                                    )
                                }
                            }
                        }
                        if (user.intersexCondition == "other") {
                            OutlinedTextField(
                                value = customCondition,
                                onValueChange = { customCondition = it },
                                modifier = Modifier.fillMaxWidth(),
                                label = { Text("Describe the variation") },
                                shape = RoundedCornerShape(18.dp)
                            )
                            TextButton(onClick = { onSave(user.copy(customIntersexCondition = customCondition.trim())) }) {
                                Text("Save description")
                            }
                        }
                        val focus = when (user.intersexCondition) {
                            "turner" -> "Discuss calcium and vitamin D needs with your clinician."
                            "klinefelter" -> "Discuss body composition and insulin-resistance screening with your clinician."
                            "cais", "pais" -> "Use clinician guidance for hormone and laboratory interpretation."
                            "cah" -> "Follow your clinician's plan for adrenal and electrolyte monitoring."
                            else -> null
                        }
                        focus?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                    } else {
                        Text("Base chromosome profile", style = MaterialTheme.typography.labelLarge)
                        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                            listOf("XX", "XY").forEachIndexed { index, chromosome ->
                                SegmentedButton(
                                    selected = user.chromosomes == chromosome,
                                    onClick = { onSave(user.copy(chromosomes = chromosome)) },
                                    shape = SegmentedButtonDefaults.itemShape(index, 2),
                                    label = { Text(chromosome) }
                                )
                            }
                        }
                        SwitchSetting(
                            title = "Hormone therapy",
                            checked = user.isOnHormones,
                            onCheckedChange = { onSave(user.copy(isOnHormones = it)) }
                        )
                    }
                }
            }

            AnimatedVisibility(visible = user.isOnHormones) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Hormone therapy details", style = MaterialTheme.typography.titleMedium, color = RosePrimary)
                    Box {
                        OutlinedButton(onClick = { hormoneTypeMenu = true }, modifier = Modifier.fillMaxWidth()) {
                            Text("Dominant hormone: $hormoneTypeLabel")
                        }
                        DropdownMenu(expanded = hormoneTypeMenu, onDismissRequest = { hormoneTypeMenu = false }) {
                            listOf("estrogen" to "Estrogen", "testosterone" to "Testosterone", "other" to "Other / mixed").forEach { (key, label) ->
                                DropdownMenuItem(
                                    text = { Text(label) },
                                    onClick = { onSave(user.copy(hormoneType = key)); hormoneTypeMenu = false }
                                )
                            }
                        }
                    }
                    OutlinedTextField(
                        value = regimen,
                        onValueChange = { regimen = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Active ingredient(s) / regimen") },
                        minLines = 2,
                        maxLines = 4,
                        shape = RoundedCornerShape(18.dp)
                    )
                    OutlinedTextField(
                        value = dosage,
                        onValueChange = { dosage = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Dosage and frequency (e.g. mg/day)") },
                        shape = RoundedCornerShape(18.dp)
                    )
                    OutlinedTextField(
                        value = startDate,
                        onValueChange = { startDate = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Therapy start date (YYYY-MM-DD)") },
                        shape = RoundedCornerShape(18.dp)
                    )
                    OutlinedTextField(
                        value = monthsAtTarget,
                        onValueChange = { monthsAtTarget = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Months at target hormone levels (0 = estimate from start date)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        shape = RoundedCornerShape(18.dp)
                    )
                    SwitchSetting(
                        title = "Hormone levels at target (clinician-confirmed)",
                        checked = user.hormoneLevelsAtTarget,
                        onCheckedChange = { onSave(user.copy(hormoneLevelsAtTarget = it)) }
                    )
                    Text("Optional latest serum levels", style = MaterialTheme.typography.labelLarge)
                    OutlinedTextField(
                        value = estradiol,
                        onValueChange = { estradiol = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Estradiol (pg/mL)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        shape = RoundedCornerShape(18.dp)
                    )
                    OutlinedTextField(
                        value = testosterone,
                        onValueChange = { testosterone = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Testosterone (ng/dL)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        shape = RoundedCornerShape(18.dp)
                    )
                }
            }

            OutlinedTextField(
                value = bodyFat,
                onValueChange = { bodyFat = it },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Body fat % (optional; uses Katch–McArdle)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                shape = RoundedCornerShape(18.dp)
            )
            SwitchSetting(
                title = "Active menstrual cycle",
                checked = user.menstrualCycleActive,
                onCheckedChange = { onSave(user.copy(menstrualCycleActive = it)) }
            )
            Text(
                "BMR estimate: ${clinical.bmrKcal} kcal/day · ${clinical.formula} · ${clinical.referenceProfile} reference profile · ${clinical.ironTargetMg} mg/day iron reference",
                style = MaterialTheme.typography.bodySmall,
                color = RosePrimary
            )
            Text(
                clinical.guidanceNote ?: "Use laboratory reference intervals and review clinical decisions with your healthcare professional. These estimates are not validated treatment guidance.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Button(
                onClick = {
                    val months = monthsAtTarget.toIntOrNull()
                    val estradiolValue = estradiol.toOptionalDouble()
                    val testosteroneValue = testosterone.toOptionalDouble()
                    val bodyFatValue = bodyFat.toOptionalDouble()
                    val date = startDate.trim().ifBlank { null }
                    val validDate = date?.let {
                        try {
                            java.time.LocalDate.parse(it)
                            true
                        } catch (_: java.time.format.DateTimeParseException) {
                            false
                        }
                    } ?: true
                    if (months == null || months < 0 || !validDate ||
                        (estradiol.isNotBlank() && estradiolValue == null) ||
                        (testosterone.isNotBlank() && testosteroneValue == null) ||
                        (bodyFat.isNotBlank() && bodyFatValue == null)
                    ) {
                        Toast.makeText(context, "Check the date and numeric values, then try again.", Toast.LENGTH_LONG).show()
                    } else {
                        onSave(
                            user.copy(
                                hormoneRegimenList = regimen.trim(),
                                hormoneDosage = dosage.trim(),
                                hormoneStartDate = date,
                                monthsAtTargetHormone = months,
                                estradiolPgMl = estradiolValue,
                                testosteroneNgDl = testosteroneValue,
                                bodyFatPercent = bodyFatValue
                            )
                        )
                        Toast.makeText(context, "Clinical profile saved on this device.", Toast.LENGTH_SHORT).show()
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) { Text("Save biological profile") }
        }
    }
}

@Composable
private fun SwitchSetting(
    title: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(title, modifier = Modifier.weight(1f).padding(end = 8.dp))
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

private fun String.toOptionalDouble(): Double? = if (isBlank()) null else toDoubleOrNull()

private fun exportPeriodLabel(days: Int): String = when (days) {
    7 -> "Weekly"
    14 -> "Biweekly"
    30 -> "Monthly"
    60 -> "Bimonthly"
    90 -> "Quarterly"
    180 -> "Half-yearly"
    else -> "Yearly"
}

@Composable
private fun SurfaceCard(
    modifier: Modifier = Modifier,
    color: Color = SurfaceLow,
    content: @Composable ColumnScope.() -> Unit
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(26.dp),
        color = color,
        border = BorderStroke(1.dp, OutlineVariant),
        content = { Column(content = content) }
    )
}

@Composable
private fun SectionTitle(title: String, icon: androidx.compose.ui.graphics.vector.ImageVector, tint: Color, modifier: Modifier = Modifier) {
    Row(modifier.padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(20.dp))
        Text(title, modifier = Modifier.padding(start = 8.dp), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun Metric(label: String, value: String, tint: Color) {
    Column {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.titleSmall, color = tint, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun NutrientLine(label: String, amount: Double, reference: Double, color: Color) {
    Column {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, color = color, fontWeight = FontWeight.SemiBold)
            Text("${amount.toInt()} / ${reference.toInt()} g", color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        LinearProgressIndicator(
            progress = { (amount / reference).toFloat().coerceIn(0f, 1f) },
            modifier = Modifier.fillMaxWidth().height(6.dp).padding(top = 3.dp),
            color = color,
            trackColor = SurfaceHighest
        )
    }
}

@Composable
private fun WeightChart(values: List<Double>, target: Double) {
    if (values.isEmpty()) return
    val low = minOf(values.minOrNull() ?: target, target) - 2
    val high = maxOf(values.maxOrNull() ?: target, target) + 2
    Canvas(Modifier.fillMaxWidth().height(150.dp).padding(vertical = 12.dp)) {
        val stepX = size.width / (values.size.coerceAtLeast(2) - 1)
        val y = { value: Double -> size.height - ((value - low) / (high - low)).toFloat() * size.height }
        drawLine(ActivityTeal.copy(alpha = 0.35f), androidx.compose.ui.geometry.Offset(0f, y(target)), androidx.compose.ui.geometry.Offset(size.width, y(target)), 1.dp.toPx())
        values.zipWithNext().forEachIndexed { index, (first, second) ->
            drawLine(ActivityTeal, androidx.compose.ui.geometry.Offset(index * stepX, y(first)), androidx.compose.ui.geometry.Offset((index + 1) * stepX, y(second)), 3.dp.toPx())
        }
        values.forEachIndexed { index, value ->
            drawCircle(ActivityTeal, 4.dp.toPx(), androidx.compose.ui.geometry.Offset(index * stepX, y(value)))
        }
    }
    Text("Target $target kg · latest ${values.last()} kg", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable
private fun EntryDialog(
    title: String,
    fields: List<Pair<String, String>>,
    onSave: (List<String>) -> Unit,
    onDismiss: () -> Unit
) {
    val values = remember(title) { fields.map { it.second }.toMutableStateList() }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                fields.forEachIndexed { index, field ->
                    OutlinedTextField(
                        value = values[index],
                        onValueChange = { values[index] = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text(field.first) },
                        singleLine = true,
                        shape = RoundedCornerShape(16.dp),
                        keyboardOptions = KeyboardOptions(
                            keyboardType = if (field.first.contains("name", true) || field.first.contains("meal", true) ||
                                field.first.contains("sex", true) || field.first.contains("test", true) ||
                                field.first.contains("unit", true) || field.first.contains("dosage", true) ||
                                field.first.contains("frequency", true) || field.first.contains("plan", true)
                            ) KeyboardType.Text else KeyboardType.Decimal
                        )
                    )
                }
            }
        },
        confirmButton = { TextButton(onClick = { onSave(values.toList()) }) { Text("Save") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}
