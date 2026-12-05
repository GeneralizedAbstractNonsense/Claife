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
import com.claife.ui.theme.*
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.launch

private enum class MainTab(val label: String) {
    HOME("Home"), NUTRIENTS("Nutrienti"), PROFILE("Profilo")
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
                            Icon(Icons.Default.Menu, contentDescription = "Apri menu")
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
        Text("Strumenti rapidi", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(20.dp))
        SectionTitle("Lista della spesa", Icons.Default.ShoppingCart, MedsAmber)
        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = shoppingName, onValueChange = { shoppingName = it },
                modifier = Modifier.weight(1f), label = { Text("Aggiungi articolo") },
                singleLine = true, shape = RoundedCornerShape(18.dp)
            )
            IconButton(onClick = { model.addShoppingItem(shoppingName, recurring); shoppingName = "" }) {
                Icon(Icons.Default.Add, contentDescription = "Aggiungi")
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = recurring, onCheckedChange = { recurring = it })
            Text("Articolo ricorrente")
            Spacer(Modifier.weight(1f))
            TextButton(onClick = {
                items.filter { it.isRecurring }.forEach { model.addShoppingItem(it.name, true) }
            }) { Text("Riaggiungi abituali") }
        }
        LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(vertical = 4.dp)) {
            items(items, key = { it.id }) { item ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(item.isChecked, onCheckedChange = { model.toggleShoppingItem(item) })
                    Text(
                        item.name + if (item.isRecurring) "  ·  ricorrente" else "",
                        modifier = Modifier.weight(1f),
                        color = if (item.isChecked) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface
                    )
                    TextButton(onClick = { model.deleteShoppingItem(item.id) }) { Text("×") }
                }
            }
        }
        SectionTitle("Note", Icons.Default.FavoriteBorder, RosePrimary)
        OutlinedTextField(
            value = noteText, onValueChange = { noteText = it },
            modifier = Modifier.fillMaxWidth().height(125.dp),
            label = { Text("Sintomi, idee pasti, promemoria…") },
            shape = RoundedCornerShape(18.dp)
        )
        Button(
            onClick = { model.saveNote(noteText) },
            modifier = Modifier.align(Alignment.End).padding(top = 8.dp)
        ) { Text("Salva nota") }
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
    var mealDialog by remember { mutableStateOf<FoodEntity?>(null) }
    var walkDialog by remember { mutableStateOf(false) }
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
            Text(LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE, d MMMM")), color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(20.dp)) {
                    Text("Bilancio di oggi", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(14.dp))
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text("$remaining", style = MaterialTheme.typography.displaySmall, color = RosePrimary, fontWeight = FontWeight.Bold)
                        Text(" kcal rimanenti", modifier = Modifier.padding(start = 8.dp, bottom = 7.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    LinearProgressIndicator(
                        progress = { (intakeCalories / goal.coerceAtLeast(1)).toFloat().coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth().height(8.dp),
                        color = RosePrimary,
                        trackColor = SurfaceHighest
                    )
                    Spacer(Modifier.height(12.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Metric("Assunte", "${intakeCalories.toInt()} kcal", RosePrimary)
                        Metric("Bruciate", "${burned.toInt()} kcal", ActivityTeal)
                        Metric("Obiettivo", "$goal kcal", MaterialTheme.colorScheme.onSurface)
                    }
                }
            }
        }
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                SectionTitle("Diario pasti", Icons.Default.Restaurant, RosePrimary, Modifier.weight(1f))
                TextButton(onClick = { walkDialog = true }) {
                    Icon(Icons.AutoMirrored.Filled.DirectionsWalk, contentDescription = null, tint = ActivityTeal)
                    Text("Camminata", color = ActivityTeal)
                }
            }
            if (logs.isEmpty()) {
                Text("Aggiungi un alimento dal database per iniziare.", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(8.dp))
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
            SectionTitle("Aggiungi alimento", Icons.Default.Add, RosePrimary)
            if (foods.isEmpty()) {
                Text("Crea il tuo primo alimento nella scheda Nutrienti.", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(8.dp))
            } else {
                foods.take(8).forEach { food ->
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
            SectionTitle("Farmaci e vitamine", Icons.Default.FavoriteBorder, PillPink)
            if (medications.isEmpty()) Text("Nessuna terapia programmata. Aggiungila dal Profilo.", color = MaterialTheme.colorScheme.onSurfaceVariant)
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
            title = "Registra ${food.name}",
            fields = listOf(
                "Quantità" to "100",
                "Unità (g, ml, Cucchiaino raso, Cucchiaino colmo, Cucchiaio raso, Cucchiaio colmo, Mestolo)" to "g",
                "Pasto (Colazione/Pranzo/Cena/Spuntini)" to "Pranzo"
            ),
            onSave = { values ->
                val amount = values[0].toDoubleOrNull() ?: 0.0
                val spoonMl = when (values[1].trim().lowercase()) {
                    "ml" -> 1.0
                    "cucchiaino raso" -> 5.0
                    "cucchiaino colmo" -> 7.5
                    "cucchiaio raso" -> 15.0
                    "cucchiaio colmo" -> 22.5
                    "mestolo" -> 100.0
                    else -> 0.0
                }
                val grams = if (spoonMl > 0) amount * spoonMl * food.densityGramsPerMl else amount
                model.logFood(food, grams, values[2].ifBlank { "Spuntini" })
                mealDialog = null
            },
            onDismiss = { mealDialog = null }
        )
    }
    if (walkDialog) {
        EntryDialog(
            title = "Nuova camminata",
            fields = listOf("Distanza (km)" to "", "Durata (minuti)" to "", "Dislivello positivo (m)" to "0", "Passi (opzionale)" to "0"),
            onSave = { v ->
                val distance = v[0].toDoubleOrNull()
                val duration = v[1].toDoubleOrNull()
                if (distance != null && duration != null) model.addWalk(distance, duration, v[2].toDoubleOrNull() ?: 0.0, v[3].toIntOrNull() ?: 0)
                walkDialog = false
            },
            onDismiss = { walkDialog = false }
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
            Toast.makeText(context, "Consenti l'accesso alla fotocamera per scansionare un prodotto.", Toast.LENGTH_LONG).show()
        }
    }
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Text("Nutrienti di oggi", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    NutrientLine("Proteine", logs.sumOf { it.proteinGrams }, proteinReference, ProteinBlue)
                    NutrientLine("Carboidrati", logs.sumOf { it.carbsGrams }, carbsReference, CarbsPurple)
                    NutrientLine("Grassi", logs.sumOf { it.fatGrams }, fatReference, FatsOrange)
                    NutrientLine("Fibre", logs.sumOf { it.fiberGrams }, 25.0, FiberGreen)
                    Text("Stime orientative: proteine 1,2 g/kg; carboidrati e grassi calcolati sul target del profilo. Non sostituiscono indicazioni mediche.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        item {
            SectionTitle("Database alimenti", Icons.Default.Restaurant, ProteinBlue)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { foodDialog = true }) { Icon(Icons.Default.Add, null); Text(" Crea alimento") }
                OutlinedButton(onClick = {
                    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        scannerOpen = true
                    } else {
                        cameraPermission.launch(Manifest.permission.CAMERA)
                    }
                }) { Text("Scansiona QR / barcode") }
            }
        }
        items(foods, key = { "food-${it.id}" }) { food ->
            SurfaceCard {
                Column(Modifier.padding(16.dp)) {
                    Text(food.name, fontWeight = FontWeight.SemiBold)
                    Text("${food.caloriesPer100g.toInt()} kcal · P ${food.proteinPer100g} g · C ${food.carbsPer100g} g · G ${food.fatPer100g} g / 100 g", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (food.densityGramsPerMl != 1.0) Text("Densità ${food.densityGramsPerMl} g/ml · cucchiai speciali", color = MedsAmber, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        item {
            SectionTitle("Ricettario", Icons.Default.Restaurant, CarbsPurple)
            Button(onClick = { recipeDialog = true }) { Icon(Icons.Default.Add, null); Text(" Crea ricetta") }
        }
        items(recipes, key = { "recipe-${it.id}" }) { recipe ->
            SurfaceCard {
                Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(recipe.name, fontWeight = FontWeight.SemiBold)
                        Text("${recipe.caloriesPerServing.toInt()} kcal / porzione", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    TextButton(onClick = { model.logRecipe(recipe, "Pranzo") }) { Text("Aggiungi") }
                }
            }
        }
    }
    if (foodDialog) EntryDialog(
        title = "Nuovo alimento",
        fields = listOf("Nome" to "", "kcal per 100 g" to "", "Proteine (g)" to "0", "Carboidrati (g)" to "0", "Grassi (g)" to "0", "Fibre (g)" to "0", "Densità (g/ml)" to "1"),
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
        title = "Nuova ricetta (valori per porzione)",
        fields = listOf("Nome" to "", "kcal" to "", "Proteine (g)" to "0", "Carboidrati (g)" to "0", "Grassi (g)" to "0"),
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
                            if (found == null) "Prodotto non trovato. Puoi inserirlo manualmente." else "${found.name} salvato nel database locale.",
                            Toast.LENGTH_LONG
                        ).show()
                    } catch (error: java.io.IOException) {
                        Toast.makeText(context, "Catalogo online non raggiungibile. Puoi inserire il prodotto manualmente.", Toast.LENGTH_LONG).show()
                    }
                }
            },
            onCameraError = { message -> Toast.makeText(context, message, Toast.LENGTH_SHORT).show() },
            onDismiss = { scannerOpen = false }
        )
    }
}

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
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Text("Profilo e salute", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(18.dp)) {
                    Text("${user.weightKg} kg → ${user.targetWeightKg} kg", style = MaterialTheme.typography.titleLarge, color = ActivityTeal)
                    Text("BMR ${energy.bmr} kcal · TDEE ${energy.tdee} kcal", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Attività ${energy.activityLabel} · obiettivo ${goal} kcal/die", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Stima basata su profilo e camminate registrate negli ultimi 7 giorni.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row {
                        TextButton(onClick = { profileDialog = true }) { Text("Modifica profilo") }
                        TextButton(onClick = { weightDialog = true }) { Text("Registra peso") }
                    }
                }
            }
            if (weights.isNotEmpty()) {
                SurfaceCard {
                    Column(Modifier.padding(16.dp)) {
                        Text("Andamento peso", style = MaterialTheme.typography.titleMedium)
                        WeightChart(weights.take(30).reversed().map { it.weightKg }, user.targetWeightKg)
                    }
                }
            }
        }
        item {
            SectionTitle("Terapie", Icons.Default.FavoriteBorder, PillPink)
            Button(onClick = { medicationDialog = true }) { Icon(Icons.Default.Add, null); Text(" Aggiungi farmaco o vitamina") }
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
            SectionTitle("Analisi del sangue", Icons.Default.FavoriteBorder, ClinicalNormal)
            Button(onClick = { testDialog = true }) { Icon(Icons.Default.Add, null); Text(" Aggiungi risultato") }
        }
        items(tests, key = { "test-${it.id}" }) { test ->
            val normal = test.value in test.referenceMin..test.referenceMax
            SurfaceCard(color = if (normal) SurfaceLow else Color(0xFF3F121D)) {
                Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text(test.testName, fontWeight = FontWeight.SemiBold)
                        Text("Range ${test.referenceMin}–${test.referenceMax} ${test.unit}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text("${test.value} ${test.unit}", color = if (normal) ClinicalNormal else ClinicalError, fontWeight = FontWeight.Bold)
                }
            }
        }
        item {
            SectionTitle("Esporta dati", Icons.Default.Add, RosePrimary)
            Text("Esportazione strutturata di diario, attività, peso, terapie e referti.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            Row {
                    Box {
                        TextButton(onClick = { showPeriodMenu = true }) { Text("Periodo: ${exportPeriodLabel(periodDays)}") }
                        DropdownMenu(expanded = showPeriodMenu, onDismissRequest = { showPeriodMenu = false }) {
                            listOf(7 to "Settimanale", 14 to "Bisettimanale", 30 to "Mensile", 60 to "Bimensile", 90 to "Trimestrale", 180 to "Semestrale", 365 to "Annuale").forEach { (days, label) ->
                                DropdownMenuItem(text = { Text(label) }, onClick = { periodDays = days; showPeriodMenu = false })
                            }
                        }
                    }
                    TextButton(onClick = { model.exportJson(periodDays.toLong()) }) { Text("Esporta JSON") }
                    TextButton(onClick = { model.exportPdf(periodDays.toLong()) }) { Text("Esporta PDF") }
            }
            Text("Intervallo attivo: ${LocalDate.now().minusDays(periodDays - 1L)} – ${LocalDate.now()}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
    if (profileDialog) EntryDialog(
        title = "Dati personali e obiettivo",
        fields = listOf(
            "Età" to user.age.toString(), "Sesso (female/male/other)" to user.sex,
            "Altezza (cm)" to user.heightCm.toString(), "Peso (kg)" to user.weightKg.toString(),
            "Peso obiettivo (kg)" to user.targetWeightKg.toString(), "Limite kcal manuale" to user.calorieLimit.toString(),
            "Piano (sostenibile/manuale)" to if (user.sustainablePlan) "sostenibile" else "manuale"
        ),
        onSave = { v ->
            model.saveProfile(
                user.copy(
                    age = v[0].toIntOrNull() ?: user.age, sex = v[1],
                    heightCm = v[2].toDoubleOrNull() ?: user.heightCm, weightKg = v[3].toDoubleOrNull() ?: user.weightKg,
                    targetWeightKg = v[4].toDoubleOrNull() ?: user.targetWeightKg, calorieLimit = v[5].toIntOrNull() ?: user.calorieLimit,
                    sustainablePlan = v.getOrNull(6)?.equals("sostenibile", true) ?: user.sustainablePlan
                )
            )
            profileDialog = false
        },
        onDismiss = { profileDialog = false }
    )
    if (weightDialog) EntryDialog(
        title = "Nuova pesata",
        fields = listOf("Peso (kg)" to user.weightKg.toString()),
        onSave = { v -> v[0].toDoubleOrNull()?.let(model::addWeight); weightDialog = false },
        onDismiss = { weightDialog = false }
    )
    if (medicationDialog) EntryDialog(
        title = "Nuova terapia",
        fields = listOf("Nome" to "", "Dosaggio" to "", "Frequenza" to "Ogni giorno"),
        onSave = { v -> model.addMedication(v[0], v[1], v[2]); medicationDialog = false },
        onDismiss = { medicationDialog = false }
    )
    if (testDialog) EntryDialog(
        title = "Risultato analisi",
        fields = listOf("Esame" to "", "Valore" to "", "Unità" to "", "Range min" to "", "Range max" to ""),
        onSave = { v ->
            val value = v[1].toDoubleOrNull(); val min = v[3].toDoubleOrNull(); val max = v[4].toDoubleOrNull()
            if (value != null && min != null && max != null) model.addBloodTest(v[0], value, v[2], min, max)
            testDialog = false
        },
        onDismiss = { testDialog = false }
    )
}

private fun exportPeriodLabel(days: Int): String = when (days) {
    7 -> "Settimanale"
    14 -> "Bisettimanale"
    30 -> "Mensile"
    60 -> "Bimensile"
    90 -> "Trimestrale"
    180 -> "Semestrale"
    else -> "Annuale"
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
    Text("Obiettivo $target kg · ultimo dato ${values.last()} kg", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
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
                            keyboardType = if (field.first.contains("Nome") || field.first.contains("Pasto") ||
                                field.first.contains("sesso", true) || field.first.contains("Esame") ||
                                field.first.contains("Unità") || field.first.contains("Dosaggio") ||
                                field.first.contains("Frequenza") || field.first.contains("Piano")
                            ) KeyboardType.Text else KeyboardType.Decimal
                        )
                    )
                }
            }
        },
        confirmButton = { TextButton(onClick = { onSave(values.toList()) }) { Text("Salva") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Annulla") } }
    )
}
