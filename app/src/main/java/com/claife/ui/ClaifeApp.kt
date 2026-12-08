package com.claife.ui

import android.Manifest
import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.content.pm.PackageManager
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.DirectionsWalk
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Restaurant
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Remove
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
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.Period
import java.time.temporal.ChronoUnit
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.launch

private enum class MainTab(val label: String) {
    HOME("Home"), NUTRIENTS("Nutrition"), PROFILE("Profile")
}

@Composable
private fun BloodTestEntryDialog(
    onSave: (String, Double, String, Double, Double, LocalDateTime) -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var name by rememberSaveable { mutableStateOf("") }
    var value by rememberSaveable { mutableStateOf("") }
    var unit by rememberSaveable { mutableStateOf("") }
    var minimum by rememberSaveable { mutableStateOf("") }
    var maximum by rememberSaveable { mutableStateOf("") }
    var dateText by rememberSaveable { mutableStateOf(LocalDate.now().toString()) }
    var timeText by rememberSaveable { mutableStateOf(LocalTime.now().withSecond(0).withNano(0).toString()) }
    val date = LocalDate.parse(dateText)
    val time = LocalTime.parse(timeText)
    val parsedValue = value.toDoubleOrNull()
    val parsedMinimum = minimum.toDoubleOrNull()
    val parsedMaximum = maximum.toDoubleOrNull()
    val valid = name.isNotBlank() && parsedValue != null && parsedMinimum != null &&
        parsedMaximum != null && parsedMinimum <= parsedMaximum

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add blood test result") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(name, { name = it }, Modifier.fillMaxWidth(), label = { Text("Test name") }, shape = RoundedCornerShape(16.dp))
                OutlinedTextField(
                    value, { value = it }, Modifier.fillMaxWidth(), label = { Text("Value") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), shape = RoundedCornerShape(16.dp)
                )
                OutlinedTextField(unit, { unit = it }, Modifier.fillMaxWidth(), label = { Text("Unit") }, shape = RoundedCornerShape(16.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        minimum, { minimum = it }, Modifier.weight(1f), label = { Text("Lab min") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), shape = RoundedCornerShape(16.dp)
                    )
                    OutlinedTextField(
                        maximum, { maximum = it }, Modifier.weight(1f), label = { Text("Lab max") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), shape = RoundedCornerShape(16.dp)
                    )
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = {
                            DatePickerDialog(
                                context,
                                { _, year, month, day -> dateText = LocalDate.of(year, month + 1, day).toString() },
                                date.year,
                                date.monthValue - 1,
                                date.dayOfMonth
                            ).show()
                        },
                        modifier = Modifier.weight(1f)
                    ) { Text(date.toString()) }
                    OutlinedButton(
                        onClick = {
                            TimePickerDialog(
                                context,
                                { _, hour, minute -> timeText = LocalTime.of(hour, minute).toString() },
                                time.hour,
                                time.minute,
                                android.text.format.DateFormat.is24HourFormat(context)
                            ).show()
                        },
                        modifier = Modifier.weight(1f)
                    ) { Text(time.format(DateTimeFormatter.ofPattern("HH:mm"))) }
                }
                Text(
                    "Use the reference interval printed by the laboratory.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        },
        confirmButton = {
            TextButton(
                enabled = valid,
                onClick = {
                    onSave(
                        name.trim(),
                        parsedValue!!,
                        unit.trim(),
                        parsedMinimum!!,
                        parsedMaximum!!,
                        LocalDateTime.of(date, time)
                    )
                }
            ) { Text("Save result") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ClaifeApp(model: ClaifeViewModel) {
    var selectedTab by rememberSaveable { mutableStateOf(MainTab.HOME) }
    val profile by model.profile.collectAsStateWithLifecycle()
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            scope.launch {
                try {
                    val content = context.contentResolver.openInputStream(uri)
                        ?.bufferedReader()
                        ?.use { it.readText() }
                        ?: throw java.io.IOException("The selected file could not be opened.")
                    val imported = model.importBackupJson(content)
                    Toast.makeText(context, "Imported $imported records and profile data.", Toast.LENGTH_LONG).show()
                } catch (error: org.json.JSONException) {
                    Toast.makeText(context, "That file is not a valid Claife JSON backup.", Toast.LENGTH_LONG).show()
                } catch (error: java.io.IOException) {
                    Toast.makeText(context, error.localizedMessage ?: "Could not read the backup file.", Toast.LENGTH_LONG).show()
                }
            }
        }
    }
    if (profile == null) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = RosePrimary)
        }
    } else if (profile?.onboardingComplete != true) {
        OnboardingWizard(
            profile = profile ?: UserProfileEntity(),
            onSave = model::saveProfile,
            onImport = { importLauncher.launch(arrayOf("application/json")) },
            onFinish = { model.saveProfile(it.copy(onboardingComplete = true)) }
        )
    } else {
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
            BoxWithConstraints(Modifier.fillMaxSize()) {
                val wideLayout = maxWidth >= 840.dp
                Scaffold(
                containerColor = OledBlack,
                topBar = {
                    TopAppBar(
                        title = { Text(selectedTab.label, fontWeight = FontWeight.SemiBold) },
                        navigationIcon = {
                            IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                Icon(Icons.Default.Menu, contentDescription = "Open menu")
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = OledBlack)
                    )
                },
                bottomBar = if (wideLayout) {
                    {}
                } else {
                    {
                    NavigationBar(containerColor = SurfaceLow) {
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
                }
            ) { padding ->
                if (wideLayout) {
                    Row(Modifier.fillMaxSize().padding(padding)) {
                        NavigationRail(containerColor = SurfaceLow) {
                            MainTab.entries.forEach { tab ->
                                NavigationRailItem(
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
                                    label = { Text(tab.label) },
                                    alwaysShowLabel = true
                                )
                            }
                        }
                        Box(Modifier.weight(1f).fillMaxHeight()) {
                            when (selectedTab) {
                                MainTab.HOME -> HomeScreen(model, Modifier.fillMaxSize())
                                MainTab.NUTRIENTS -> NutrientsScreen(model, Modifier.fillMaxSize())
                                MainTab.PROFILE -> ProfileScreen(model, Modifier.fillMaxSize())
                            }
                        }
                    }
                } else {
                    when (selectedTab) {
                        MainTab.HOME -> HomeScreen(model, Modifier.fillMaxSize())
                        MainTab.NUTRIENTS -> NutrientsScreen(model, Modifier.fillMaxSize())
                        MainTab.PROFILE -> ProfileScreen(model, Modifier.fillMaxSize())
                    }
                }
            }
            }
        }
    }
}

@Composable
private fun OnboardingWizard(
    profile: UserProfileEntity,
    onSave: (UserProfileEntity) -> Unit,
    onImport: () -> Unit,
    onFinish: (UserProfileEntity) -> Unit
) {
    var draft by remember(profile.id) { mutableStateOf(profile) }
    var step by rememberSaveable { mutableIntStateOf(0) }
    var dateOfBirth by rememberSaveable { mutableStateOf(draft.dateOfBirth.orEmpty()) }
    var height by rememberSaveable { mutableStateOf(draft.heightCm.toString()) }
    var weight by rememberSaveable { mutableStateOf(draft.weightKg.toString()) }
    var target by rememberSaveable { mutableStateOf(draft.targetWeightKg.toString()) }
    var calorieLimit by rememberSaveable { mutableStateOf(draft.calorieLimit.toString()) }
    var goalMode by rememberSaveable { mutableStateOf(if (draft.sustainablePlan) "maintain" else "manual") }
    val context = LocalContext.current
    val steps = listOf("About you", "Your goals", "Health profile")
    LazyColumn(
        Modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text("Welcome to Claife", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            Text("Step ${step + 1} of ${steps.size} · ${steps[step]}", color = RosePrimary)
        }
        when (step) {
            0 -> item {
                SurfaceCard(color = SurfaceMid) {
                    Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("A few details help personalise your daily estimates.", style = MaterialTheme.typography.bodyMedium)
                        OutlinedTextField(
                            draft.displayName,
                            { draft = draft.copy(displayName = it) },
                            modifier = Modifier.fillMaxWidth(),
                            label = { Text("Name (optional)") },
                            shape = RoundedCornerShape(18.dp)
                        )
                        OutlinedButton(
                            onClick = {
                                val initialDate = runCatching { LocalDate.parse(dateOfBirth) }
                                    .getOrElse { LocalDate.now().minusYears(30) }
                                DatePickerDialog(
                                    context,
                                    { _, year, month, day ->
                                        dateOfBirth = LocalDate.of(year, month + 1, day).toString()
                                    },
                                    initialDate.year,
                                    initialDate.monthValue - 1,
                                    initialDate.dayOfMonth
                                ).apply {
                                    datePicker.maxDate = System.currentTimeMillis()
                                    show()
                                }
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(dateOfBirth.ifBlank { "Date of birth (YYYY-MM-DD)" })
                        }
                        Text(
                            "Age is calculated from this date. Automatic energy estimates are for adults only.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        OutlinedTextField(
                            height,
                            { height = it },
                            modifier = Modifier.fillMaxWidth(),
                            label = { Text("Height (cm)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            shape = RoundedCornerShape(18.dp)
                        )
                        OutlinedTextField(
                            weight,
                            { weight = it },
                            modifier = Modifier.fillMaxWidth(),
                            label = { Text("Current weight (kg)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            shape = RoundedCornerShape(18.dp)
                        )
                        OutlinedButton(onClick = onImport, modifier = Modifier.fillMaxWidth()) {
                            Text("Import an existing Claife JSON backup")
                        }
                    }
                }
            }
            1 -> item {
                SurfaceCard(color = SurfaceMid) {
                    Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Choose the goal that fits you. You can change it later.")
                        listOf("maintain" to "Maintain", "lose" to "Lose gradually", "manual" to "Manual target").forEach { (mode, label) ->
                            Row(
                                Modifier.fillMaxWidth().clickable { goalMode = mode },
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                RadioButton(selected = goalMode == mode, onClick = { goalMode = mode })
                                Text(label)
                            }
                        }
                        if (goalMode == "lose") {
                            OutlinedTextField(
                                target, { target = it },
                                modifier = Modifier.fillMaxWidth(),
                                label = { Text("Target weight (kg)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                singleLine = true
                            )
                        }
                        if (goalMode == "manual") {
                            OutlinedTextField(
                                calorieLimit, { calorieLimit = it },
                                modifier = Modifier.fillMaxWidth(),
                                label = { Text("Daily calorie target") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true
                            )
                        }
                        Text(
                            "Automatic calorie goals are estimates, not prescriptions. A manual target is your own setting.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
            else -> item {
                BiologicalHormoneProfileCard(draft) {
                    draft = it
                    onSave(it)
                }
                Text(
                    "These optional settings support estimates only. You can leave them unchanged and update them later.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                if (step > 0) TextButton(onClick = { step-- }) { Text("Back") } else Spacer(Modifier.width(1.dp))
                Button(
                    onClick = {
                        if (step == 1) {
                            val currentWeight = weight.toDoubleOrNull() ?: draft.weightKg
                            val targetWeight = target.toDoubleOrNull()
                            if (goalMode == "lose" && (targetWeight == null || targetWeight <= 0.0 || targetWeight >= currentWeight)) {
                                Toast.makeText(context, "Enter a target weight below your current weight.", Toast.LENGTH_LONG).show()
                                return@Button
                            }
                            if (goalMode == "manual" && (calorieLimit.toIntOrNull() ?: 0) <= 0) {
                                Toast.makeText(context, "Enter a positive daily calorie target.", Toast.LENGTH_LONG).show()
                                return@Button
                            }
                        }
                        val next = when (step) {
                            0 -> draft.copy(
                                dateOfBirth = dateOfBirth.takeIf(String::isNotBlank),
                                age = runCatching { LocalDate.parse(dateOfBirth) }.getOrNull()
                                    ?.let { Period.between(it, LocalDate.now()).years } ?: draft.age,
                                heightCm = height.toDoubleOrNull()?.takeIf { it > 0 } ?: draft.heightCm,
                                weightKg = weight.toDoubleOrNull()?.takeIf { it > 0 } ?: draft.weightKg
                            )
                            1 -> draft.copy(
                                targetWeightKg = when (goalMode) {
                                    "maintain" -> weight.toDoubleOrNull() ?: draft.weightKg
                                    "lose" -> target.toDoubleOrNull()?.takeIf { it > 0 } ?: draft.targetWeightKg
                                    else -> draft.targetWeightKg
                                },
                                calorieLimit = calorieLimit.toIntOrNull()?.takeIf { it > 0 } ?: draft.calorieLimit,
                                sustainablePlan = goalMode != "manual"
                            )
                            else -> draft
                        }
                        draft = next
                        onSave(next)
                        if (step < steps.lastIndex) step++ else onFinish(next)
                    }
                ) { Text(if (step == steps.lastIndex) "Finish setup" else "Continue") }
            }
        }
        if (step == 2) item {
            TextButton(onClick = { onFinish(draft) }, modifier = Modifier.fillMaxWidth()) {
                Text("Skip optional health details")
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
    val selectedDate by model.selectedDate.collectAsStateWithLifecycle()
    val foods by model.foods.collectAsStateWithLifecycle()
    val selectedDateWalks by model.selectedDateWalks.collectAsStateWithLifecycle()
    val medications by model.medications.collectAsStateWithLifecycle()
    val intakes by model.medicationIntakes.collectAsStateWithLifecycle()
    val profile by model.profile.collectAsStateWithLifecycle()
    val energy by model.energySummary.collectAsStateWithLifecycle()
    var foodQuery by rememberSaveable { mutableStateOf("") }
    var foodPickerOpen by rememberSaveable { mutableStateOf(false) }
    var foodCreateDialog by rememberSaveable { mutableStateOf(false) }
    var mealDialog by remember { mutableStateOf<FoodEntity?>(null) }
    var mealToDelete by remember { mutableStateOf<String?>(null) }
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
    val chosenDate = remember(selectedDate) { LocalDate.parse(selectedDate) }
    val selectedIndex = (Int.MAX_VALUE / 2L + ChronoUnit.DAYS.between(LocalDate.now(), chosenDate))
        .coerceIn(2L, Int.MAX_VALUE.toLong() - 3L).toInt()
    val dayStripState = rememberLazyListState(initialFirstVisibleItemIndex = Int.MAX_VALUE / 2 - 2)
    val displayName = profile?.displayName?.takeIf { it.isNotBlank() } ?: "there"
    val intakeCalories = logs.sumOf { it.calories }
    val burned = selectedDateWalks.sumOf { it.caloriesBurned }
    val goal = HealthCalculations.calorieGoal(profile ?: UserProfileEntity(), energy)
    val remaining = goal?.let { (it - intakeCalories).toInt() }

    LaunchedEffect(selectedIndex) {
        dayStripState.animateScrollToItem((selectedIndex - 2).coerceAtLeast(0))
    }

    Box(modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(
                        chosenDate.format(DateTimeFormatter.ISO_LOCAL_DATE),
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        if (chosenDate.isAfter(LocalDate.now())) "Planning ahead" else if (chosenDate.isBefore(LocalDate.now())) "Past day" else "Today",
                        style = MaterialTheme.typography.labelSmall,
                        color = RosePrimary
                    )
                }
                if (chosenDate != LocalDate.now()) {
                    TextButton(onClick = { model.selectDate(LocalDate.now().toString()) }) { Text("Today") }
                }
            }
            LazyRow(
                state = dayStripState,
                modifier = Modifier.fillMaxWidth().height(62.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                items(count = Int.MAX_VALUE, key = { it }) { index ->
                    val date = LocalDate.now().plusDays(index.toLong() - Int.MAX_VALUE / 2L)
                    val selected = date.toString() == selectedDate
                    TextButton(
                        onClick = { model.selectDate(date.toString()) },
                        modifier = Modifier.widthIn(min = 60.dp),
                        shape = RoundedCornerShape(18.dp),
                        colors = ButtonDefaults.textButtonColors(
                            containerColor = if (selected) RosePrimary.copy(alpha = 0.18f) else Color.Transparent,
                            contentColor = if (selected) RosePrimary else MaterialTheme.colorScheme.onSurfaceVariant
                        ),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(date.format(DateTimeFormatter.ofPattern("EEE", java.util.Locale.ENGLISH)))
                            Text(date.dayOfMonth.toString(), fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal)
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
            Text("Your day, $displayName", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(20.dp)) {
                    val goalMode = when {
                        profile?.sustainablePlan == false -> "Manual target"
                        (profile?.targetWeightKg ?: 0.0) < (profile?.weightKg ?: 0.0) -> "Gradual weight loss"
                        else -> "Maintenance"
                    }
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text("Daily calorie goal", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                        Text(goalMode, style = MaterialTheme.typography.labelMedium, color = RosePrimary)
                    }
                    Row(verticalAlignment = Alignment.Bottom, modifier = Modifier.padding(top = 12.dp)) {
                        Text(goal?.toString() ?: "—", style = MaterialTheme.typography.displayMedium, color = RosePrimary, fontWeight = FontWeight.Bold)
                        Text(" kcal / day", modifier = Modifier.padding(start = 8.dp, bottom = 8.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text(
                        if (goal != null) "Remaining today: ${remaining ?: "—"} kcal"
                        else "Complete an adult profile estimate or choose a manual goal in Profile.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(bottom = 14.dp)
                    )
                    LinearProgressIndicator(
                        progress = { if (goal == null) 0f else (intakeCalories / goal.coerceAtLeast(1)).toFloat().coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth().height(8.dp),
                        color = RosePrimary,
                        trackColor = SurfaceHighest
                    )
                    Spacer(Modifier.height(12.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Metric("Consumed", "${intakeCalories.toInt()} kcal", RosePrimary)
                        Metric("Activity today", "${burned.toInt()} kcal", ActivityTeal)
                    }
                    Text(
                        "A planning estimate, not a medical prescription. Recent logged walks affect automatic targets.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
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
                Text("Add a food to start this day’s diary.", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(8.dp))
            }
            logs.groupBy { it.meal }.forEach { (meal, mealLogs) ->
                val mealTime = mealLogs.firstNotNullOfOrNull { it.mealStartTime }
                Row(Modifier.fillMaxWidth().padding(start = 8.dp, top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(meal, color = RosePrimary, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                    mealTime?.let { Text(it, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.labelMedium) }
                    IconButton(onClick = {
                        val defaultTime = mealTime?.let { runCatching { LocalTime.parse(it) }.getOrNull() }
                            ?: when (meal.lowercase()) {
                                "breakfast" -> LocalTime.of(8, 0)
                                "lunch" -> LocalTime.of(13, 0)
                                "dinner" -> LocalTime.of(19, 0)
                                else -> LocalTime.now().withSecond(0).withNano(0)
                            }
                        TimePickerDialog(context, { _, hour, minute ->
                            model.setMealTime(selectedDate, meal, LocalTime.of(hour, minute).format(DateTimeFormatter.ofPattern("HH:mm")))
                        }, defaultTime.hour, defaultTime.minute, android.text.format.DateFormat.is24HourFormat(context)).show()
                    }) { Icon(Icons.Default.Edit, contentDescription = "Edit $meal time") }
                    IconButton(onClick = { mealToDelete = meal }) { Icon(Icons.Default.DeleteOutline, contentDescription = "Delete $meal") }
                }
                mealLogs.groupBy { it.recipeGroupId ?: "log-${it.id}" }.forEach { (groupKey, groupedLogs) ->
                    val isRecipe = groupedLogs.first().recipeGroupId != null
                    var expanded by rememberSaveable(groupKey) { mutableStateOf(false) }
                    val firstLog = groupedLogs.first()
                    val totalCalories = groupedLogs.sumOf { it.calories }
                    SurfaceCard {
                        Column {
                            Row(Modifier.fillMaxWidth().heightIn(min = 64.dp).padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                                if (isRecipe) {
                                    IconButton(onClick = { expanded = !expanded }) {
                                        Icon(if (expanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore, contentDescription = if (expanded) "Collapse recipe" else "Expand recipe")
                                    }
                                }
                                Column(Modifier.weight(1f).clickable(enabled = isRecipe) { expanded = !expanded }.padding(vertical = 10.dp)) {
                                    Text(if (isRecipe) firstLog.recipeName ?: firstLog.foodName else firstLog.foodName, fontWeight = FontWeight.Medium)
                                    Text(
                                        "${groupedLogs.sumOf { it.quantityGrams }.toInt()} g · ${totalCalories.toInt()} kcal",
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                IconButton(onClick = {
                                    if (isRecipe) model.deleteRecipeGroup(firstLog.recipeGroupId!!) else model.deleteLog(firstLog.id)
                                }) { Icon(Icons.Default.DeleteOutline, contentDescription = "Remove ${if (isRecipe) "recipe" else firstLog.foodName}") }
                            }
                            if (isRecipe && expanded) {
                                groupedLogs.forEach { ingredient ->
                                    Row(Modifier.fillMaxWidth().padding(start = 56.dp, end = 12.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Text("${ingredient.foodName} · ${ingredient.quantityGrams.toInt()} g", modifier = Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                                        Text("${ingredient.calories.toInt()} kcal", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                }
                            }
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
                        Checkbox(checked = taken, onCheckedChange = { model.toggleMedication(medication, selectedDate) })
                        Column {
                            Text(medication.name, color = PillPink)
                            Text("${medication.dosage} · ${medication.frequency}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }
    ExtendedFloatingActionButton(
        onClick = { foodPickerOpen = true },
        modifier = Modifier.align(Alignment.BottomEnd).padding(20.dp),
        containerColor = RosePrimary,
        contentColor = Color.White
    ) {
        Icon(Icons.Default.Add, contentDescription = null)
        Text("Add food", modifier = Modifier.padding(start = 8.dp))
    }
    }
    mealToDelete?.let { meal ->
        AlertDialog(
            onDismissRequest = { mealToDelete = null },
            title = { Text("Delete $meal?") },
            text = { Text("All foods recorded in this meal will be removed from this day.") },
            confirmButton = {
                TextButton(onClick = { model.deleteMeal(selectedDate, meal); mealToDelete = null }) {
                    Text("Delete meal", color = ClinicalError)
                }
            },
            dismissButton = { TextButton(onClick = { mealToDelete = null }) { Text("Cancel") } }
        )
    }
    if (foodPickerOpen) {
        AlertDialog(
            onDismissRequest = { foodPickerOpen = false },
            title = { Text("Add food") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = foodQuery,
                        onValueChange = { foodQuery = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Search saved foods") },
                        singleLine = true,
                        shape = RoundedCornerShape(18.dp)
                    )
                    OutlinedButton(
                        onClick = {
                            if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                                scannerOpen = true
                            } else {
                                cameraPermission.launch(Manifest.permission.CAMERA)
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Scan QR / barcode") }
                    TextButton(
                        onClick = { foodPickerOpen = false; foodCreateDialog = true },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Create a food") }
                    if (foods.isEmpty()) {
                        Text("Your saved foods will appear here.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    } else if (matchingFoods.isEmpty()) {
                        Text("No matching foods.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    } else {
                        LazyColumn(Modifier.heightIn(max = 300.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            items(matchingFoods.take(40), key = { it.id }) { food ->
                                TextButton(
                                    onClick = { foodPickerOpen = false; mealDialog = food },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(Modifier.fillMaxWidth()) {
                                        Text(food.name, fontWeight = FontWeight.Medium)
                                        Text("${food.caloriesPer100g.toInt()} kcal / 100 g · portion ${food.servingGrams.toInt()} g", color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { foodPickerOpen = false }) { Text("Close") } }
        )
    }
    if (foodCreateDialog) EntryDialog(
        title = "New food",
        fields = listOf(
            "Name" to "", "kcal per 100 g" to "", "Protein (g)" to "0",
            "Carbohydrates (g)" to "0", "Fat (g)" to "0", "Fibre (g)" to "0", "Density (g/ml)" to "1"
        ),
        onSave = { values ->
            model.addFood(
                values[0], values[1].toDoubleOrNull() ?: 0.0, values[2].toDoubleOrNull() ?: 0.0,
                values[3].toDoubleOrNull() ?: 0.0, values[4].toDoubleOrNull() ?: 0.0,
                values[5].toDoubleOrNull() ?: 0.0, values[6].toDoubleOrNull() ?: 1.0
            )
            foodCreateDialog = false
            foodPickerOpen = true
        },
        onDismiss = { foodCreateDialog = false }
    )
    mealDialog?.let { food ->
        EntryDialog(
            title = "Log ${food.name}",
            fields = listOf(
                "Amount" to food.servingGrams.toInt().toString(),
                "Unit (g, ml, level teaspoon, heaped teaspoon, level tablespoon, heaped tablespoon, ladle)" to "g",
                "Meal (Breakfast/Lunch/Dinner/Snack)" to "Lunch"
            ),
            onSave = { values ->
                val amount = values[0].trim().replace(',', '.').toDoubleOrNull() ?: 0.0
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
                if (grams > 0) {
                    model.logFood(food, grams, values[2].ifBlank { "Snack" })
                    mealDialog = null
                }
            },
            saveLabel = "Save food",
            isSaveEnabled = { values -> values[0].trim().replace(',', '.').toDoubleOrNull()?.let { it > 0 } == true },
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
                if (distance != null && duration != null) model.addWalk(distance, duration, v[2].toDoubleOrNull() ?: 0.0, v[3].toIntOrNull() ?: 0, selectedDate)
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
                            foodPickerOpen = false
                            mealDialog = found
                        } else {
                            Toast.makeText(context, "Food not found. You can create it from Add food.", Toast.LENGTH_LONG).show()
                        }
                    } catch (error: java.io.IOException) {
                        Toast.makeText(context, "Online food lookup is unavailable. Try again online or add it manually.", Toast.LENGTH_LONG).show()
                    } catch (error: org.json.JSONException) {
                        Toast.makeText(context, "The product details could not be read. You can add the food manually.", Toast.LENGTH_LONG).show()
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
    val selectedDate by model.selectedDate.collectAsStateWithLifecycle()
    val foods by model.foods.collectAsStateWithLifecycle()
    val recipes by model.recipes.collectAsStateWithLifecycle()
    val profile by model.profile.collectAsStateWithLifecycle()
    val user = profile ?: UserProfileEntity()
    var foodDialog by remember { mutableStateOf(false) }
    var recipeDialog by remember { mutableStateOf(false) }
    var recipeToLog by remember { mutableStateOf<RecipeEntity?>(null) }
    var foodSearch by rememberSaveable { mutableStateOf("") }
    var nutrientFilter by rememberSaveable { mutableStateOf("Any") }
    var minimumNutrient by rememberSaveable { mutableStateOf("") }
    var maximumNutrient by rememberSaveable { mutableStateOf("") }
    var scannerOpen by remember { mutableStateOf(false) }
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val visibleFoods = foods.filter { food ->
        val queryMatches = food.name.contains(foodSearch.trim(), ignoreCase = true)
        val amount = when (nutrientFilter) {
            "Calories" -> food.caloriesPer100g
            "Protein" -> food.proteinPer100g
            "Carbs" -> food.carbsPer100g
            "Fat" -> food.fatPer100g
            "Fibre" -> food.fiberPer100g
            else -> null
        }
        val minimum = minimumNutrient.trim().replace(',', '.').toDoubleOrNull()
        val maximum = maximumNutrient.trim().replace(',', '.').toDoubleOrNull()
        queryMatches && (amount == null || ((minimum == null || amount >= minimum) && (maximum == null || amount <= maximum)))
    }
    val cameraPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            scannerOpen = true
        } else {
            Toast.makeText(context, "Camera access is required to scan a food barcode.", Toast.LENGTH_LONG).show()
        }
    }
    LazyColumn(modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Text("${user.displayName.ifBlank { "Your" }}'s nutrients · $selectedDate", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            SurfaceCard(color = SurfaceMid) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    NutrientLine("Protein", logs.sumOf { it.proteinGrams }, null, ProteinBlue)
                    NutrientLine("Carbohydrates", logs.sumOf { it.carbsGrams }, null, CarbsPurple)
                    NutrientLine("Fat", logs.sumOf { it.fatGrams }, null, FatsOrange)
                    NutrientLine("Fibre", logs.sumOf { it.fiberGrams }, null, FiberGreen)
                    Text("Recorded food values only. These are not personalised targets; no iron target is inferred from cycle status. Consult a qualified professional for dietary advice.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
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
                OutlinedTextField(
                    value = foodSearch,
                    onValueChange = { foodSearch = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Search food library") },
                    singleLine = true
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Any", "Calories", "Protein", "Carbs", "Fat", "Fibre")) { nutrient ->
                        FilterChip(
                            selected = nutrientFilter == nutrient,
                            onClick = { nutrientFilter = nutrient },
                            label = { Text(nutrient) }
                        )
                    }
                }
                if (nutrientFilter != "Any") {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = minimumNutrient,
                            onValueChange = { minimumNutrient = it },
                            modifier = Modifier.weight(1f),
                            label = { Text("Min $nutrientFilter / 100 g") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
                        )
                        OutlinedTextField(
                            value = maximumNutrient,
                            onValueChange = { maximumNutrient = it },
                            modifier = Modifier.weight(1f),
                            label = { Text("Max") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
                        )
                    }
                }
            }
        }
        items(visibleFoods, key = { "food-${it.id}" }) { food ->
            SurfaceCard {
                Column(Modifier.padding(16.dp)) {
                    Text(food.name, fontWeight = FontWeight.SemiBold)
                    Text("${food.caloriesPer100g.toInt()} kcal · P ${food.proteinPer100g} g · C ${food.carbsPer100g} g · G ${food.fatPer100g} g / 100 g", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Typical portion: ${food.servingGrams.toInt()} g", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (food.densityGramsPerMl != 1.0) Text("Density ${food.densityGramsPerMl} g/ml · spoon measures", color = MedsAmber, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        if (visibleFoods.isEmpty()) {
            item { Text("No foods match these filters.", color = MaterialTheme.colorScheme.onSurfaceVariant) }
        }
        item {
            SectionTitle("Recipes", Icons.Default.Restaurant, CarbsPurple)
            Button(onClick = { recipeDialog = true }) { Icon(Icons.Default.Add, null); Text(" Create recipe") }
        }
        items(recipes, key = { "recipe-${it.id}" }) { recipe ->
            val ingredients by model.observeRecipeIngredients(recipe.id).collectAsStateWithLifecycle(initialValue = emptyList())
            val caloriesPer100g = if (recipe.totalWeightGrams > 0) recipe.caloriesPerServing * 100.0 / recipe.totalWeightGrams else recipe.caloriesPerServing
            SurfaceCard {
                Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(recipe.name, fontWeight = FontWeight.SemiBold)
                        Text("${caloriesPer100g.toInt()} kcal / 100 g", color = MaterialTheme.colorScheme.onSurfaceVariant)
                        if (ingredients.isNotEmpty()) {
                            Text(
                                ingredients.joinToString { "${it.foodName} ${it.quantityGrams.toInt()} g" },
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    TextButton(onClick = { recipeToLog = recipe }) { Text("Add") }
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
    if (recipeDialog) RecipeEditorDialog(
        foods = foods,
        onSave = { name, ingredients ->
            model.addRecipe(name, ingredients)
            recipeDialog = false
        },
        onDismiss = { recipeDialog = false }
    )
    recipeToLog?.let { recipe ->
        val ingredients by model.observeRecipeIngredients(recipe.id).collectAsStateWithLifecycle(initialValue = emptyList())
        RecipeDiaryDialog(
            recipe = recipe,
            ingredients = ingredients,
            onSave = { adjustedIngredients, meal ->
                model.logRecipe(recipe, adjustedIngredients, meal, selectedDate)
                recipeToLog = null
            },
            onDismiss = { recipeToLog = null }
        )
    }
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

private data class RecipeIngredientDraft(val food: FoodEntity, val grams: String = "100")

@Composable
private fun RecipeEditorDialog(
    foods: List<FoodEntity>,
    onSave: (String, List<Pair<FoodEntity, Double>>) -> Unit,
    onDismiss: () -> Unit
) {
    var name by rememberSaveable { mutableStateOf("") }
    var search by rememberSaveable { mutableStateOf("") }
    val ingredients = remember { mutableStateListOf<RecipeIngredientDraft>() }
    val matches = foods.filter { it.name.contains(search.trim(), ignoreCase = true) }
    val parsedIngredients = ingredients.mapNotNull { draft ->
        draft.grams.toDoubleOrNull()?.takeIf { it > 0 }?.let { draft.food to it }
    }
    val valid = name.isNotBlank() && parsedIngredients.size == ingredients.size && ingredients.isNotEmpty()

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Create recipe") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Recipe name") },
                    singleLine = true,
                    shape = RoundedCornerShape(18.dp)
                )
                Text("Ingredients", style = MaterialTheme.typography.titleSmall)
                ingredients.forEachIndexed { index, draft ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(draft.food.name, modifier = Modifier.weight(1f), maxLines = 2)
                        OutlinedTextField(
                            value = draft.grams,
                            onValueChange = { ingredients[index] = draft.copy(grams = it) },
                            modifier = Modifier.width(92.dp),
                            label = { Text("g") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            shape = RoundedCornerShape(14.dp)
                        )
                        TextButton(onClick = { ingredients.removeAt(index) }) { Text("Remove") }
                    }
                }
                OutlinedTextField(
                    value = search,
                    onValueChange = { search = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Find a saved food") },
                    singleLine = true,
                    shape = RoundedCornerShape(18.dp)
                )
                LazyColumn(Modifier.heightIn(max = 220.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    items(matches, key = { "recipe-food-${it.id}" }) { food ->
                        val alreadyAdded = ingredients.any { it.food.id == food.id }
                        TextButton(
                            onClick = {
                                if (!alreadyAdded) ingredients.add(RecipeIngredientDraft(food))
                            },
                            enabled = !alreadyAdded,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(food.name)
                                Text(if (alreadyAdded) "Added" else "Add")
                            }
                        }
                    }
                }
                Text(
                    "Nutrition is calculated from ingredient amounts; you can log any portion by weight.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        },
        confirmButton = {
            TextButton(
                enabled = valid,
                onClick = { onSave(name.trim(), parsedIngredients) }
            ) { Text("Save recipe") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}

@Composable
private fun RecipeDiaryDialog(
    recipe: RecipeEntity,
    ingredients: List<RecipeIngredientDetails>,
    onSave: (List<Pair<RecipeIngredientDetails, Double>>, String) -> Unit,
    onDismiss: () -> Unit
) {
    var portions by remember(ingredients) { mutableIntStateOf(1) }
    var meal by rememberSaveable { mutableStateOf("Lunch") }
    val quantities = remember(ingredients) {
        mutableStateMapOf<Long, String>().apply {
            ingredients.forEach { put(it.foodId, formatGrams(it.quantityGrams)) }
        }
    }
    val parsed = ingredients.mapNotNull { ingredient ->
        quantities[ingredient.foodId]?.trim()?.replace(',', '.')?.toDoubleOrNull()
            ?.takeIf { it > 0 }?.let { ingredient to it }
    }
    val valid = ingredients.isNotEmpty() && parsed.size == ingredients.size && meal.isNotBlank()

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add ${recipe.name}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("Portions", modifier = Modifier.weight(1f), style = MaterialTheme.typography.titleSmall)
                    IconButton(
                        onClick = {
                            if (portions > 1) {
                                val factor = (portions - 1).toDouble() / portions
                                quantities.keys.toList().forEach { id ->
                                    val current = quantities[id]?.toDoubleOrNull()
                                    if (current != null) quantities[id] = formatGrams(current * factor)
                                }
                                portions--
                            }
                        },
                        enabled = portions > 1
                    ) { Icon(Icons.Default.Remove, contentDescription = "Remove one portion") }
                    Text(portions.toString(), modifier = Modifier.widthIn(min = 32.dp), style = MaterialTheme.typography.titleMedium)
                    IconButton(onClick = {
                        val factor = (portions + 1).toDouble() / portions
                        quantities.keys.toList().forEach { id ->
                            val current = quantities[id]?.toDoubleOrNull()
                            if (current != null) quantities[id] = formatGrams(current * factor)
                        }
                        portions++
                    }) { Icon(Icons.Default.Add, contentDescription = "Add one portion") }
                }
                OutlinedTextField(
                    value = meal,
                    onValueChange = { meal = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Meal") },
                    singleLine = true
                )
                Text("Adjust today's ingredient amounts", style = MaterialTheme.typography.titleSmall)
                LazyColumn(Modifier.heightIn(max = 300.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    items(ingredients, key = { it.id }) { ingredient ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(ingredient.foodName, modifier = Modifier.weight(1f), maxLines = 2)
                            OutlinedTextField(
                                value = quantities[ingredient.foodId].orEmpty(),
                                onValueChange = { quantities[ingredient.foodId] = it },
                                modifier = Modifier.width(92.dp),
                                label = { Text("g") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            TextButton(enabled = valid, onClick = { onSave(parsed, meal.trim()) }) { Text("Add to diary") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}

private fun formatGrams(value: Double): String =
    if (value % 1.0 == 0.0) value.toInt().toString() else "%.1f".format(java.util.Locale.US, value)

@Composable
private fun ProfileEditorDialog(
    user: UserProfileEntity,
    energy: com.claife.domain.EnergySummary,
    onSave: (UserProfileEntity) -> Unit,
    onDismiss: () -> Unit
) {
    val initialMode = when {
        !user.sustainablePlan -> "manual"
        user.targetWeightKg < user.weightKg -> "lose"
        else -> "maintain"
    }
    var name by rememberSaveable(user.id) { mutableStateOf(user.displayName) }
    var dateOfBirth by rememberSaveable(user.id) { mutableStateOf(user.dateOfBirth.orEmpty()) }
    var height by rememberSaveable(user.id) { mutableStateOf(user.heightCm.toString()) }
    var weight by rememberSaveable(user.id) { mutableStateOf(user.weightKg.toString()) }
    var target by rememberSaveable(user.id) { mutableStateOf(user.targetWeightKg.toString()) }
    var limit by rememberSaveable(user.id) { mutableStateOf(user.calorieLimit.toString()) }
    var goalMode by rememberSaveable(user.id) { mutableStateOf(initialMode) }
    var validationMessage by remember { mutableStateOf<String?>(null) }

    val parsedDate = dateOfBirth.takeIf(String::isNotBlank)?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
    val parsedWeight = weight.toDoubleOrNull()
    val parsedHeight = height.toDoubleOrNull()
    val parsedTarget = target.toDoubleOrNull()
    val parsedLimit = limit.toIntOrNull()
    val previewProfile = user.copy(
        dateOfBirth = dateOfBirth.takeIf(String::isNotBlank),
        age = parsedDate?.let { Period.between(it, LocalDate.now()).years } ?: user.age,
        heightCm = parsedHeight ?: user.heightCm,
        weightKg = parsedWeight ?: user.weightKg,
        targetWeightKg = when (goalMode) {
            "maintain" -> parsedWeight ?: user.weightKg
            "lose" -> parsedTarget ?: user.targetWeightKg
            else -> user.targetWeightKg
        },
        calorieLimit = parsedLimit ?: user.calorieLimit,
        sustainablePlan = goalMode != "manual"
    )
    val previewGoal = if (goalMode == "lose" && parsedTarget != null && parsedWeight != null && parsedTarget >= parsedWeight) {
        null
    } else {
        HealthCalculations.calorieGoal(previewProfile, energy)
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Profile and daily goal") },
        text = {
            Column(
                Modifier.fillMaxWidth().heightIn(max = 560.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(name, { name = it }, Modifier.fillMaxWidth(), label = { Text("Name") }, singleLine = true)
                OutlinedTextField(
                    dateOfBirth, { dateOfBirth = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Date of birth · YYYY-MM-DD") },
                    supportingText = { Text("Age is calculated locally. Leave blank to keep an older age-only profile.") },
                    singleLine = true
                )
                OutlinedTextField(
                    height, { height = it }, Modifier.fillMaxWidth(), label = { Text("Height (cm)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true
                )
                OutlinedTextField(
                    weight, { weight = it }, Modifier.fillMaxWidth(), label = { Text("Current weight (kg)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true
                )
                Text("Daily calorie goal", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                listOf("maintain" to "Maintain", "lose" to "Lose gradually", "manual" to "Manual target").forEach { (mode, label) ->
                    Row(
                        Modifier.fillMaxWidth().clickable { goalMode = mode },
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        RadioButton(selected = goalMode == mode, onClick = { goalMode = mode })
                        Text(label)
                    }
                }
                if (goalMode == "lose") {
                    OutlinedTextField(
                        target, { target = it }, Modifier.fillMaxWidth(), label = { Text("Target weight (kg)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true
                    )
                }
                if (goalMode == "manual") {
                    OutlinedTextField(
                        limit, { limit = it }, Modifier.fillMaxWidth(), label = { Text("Daily calorie target") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true
                    )
                }
                val goalPreviewText = when {
                    goalMode == "lose" && parsedTarget != null && parsedWeight != null && parsedTarget >= parsedWeight ->
                        "Set a target below your current weight to preview a gradual-loss estimate."
                    previewGoal == null -> "No automatic estimate with these profile details. You can choose a manual target."
                    goalMode == "manual" -> "Manual target: $previewGoal kcal/day."
                    else -> "${if (goalMode == "maintain") "Maintenance" else "Gradual-loss"} estimate: $previewGoal kcal/day."
                }
                Text(goalPreviewText, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                validationMessage?.let { Text(it, color = ClinicalError, style = MaterialTheme.typography.bodySmall) }
            }
        },
        confirmButton = {
            TextButton(onClick = {
                val birthDate = if (dateOfBirth.isBlank()) null else parsedDate
                val validDate = dateOfBirth.isBlank() || (birthDate != null && !birthDate.isAfter(LocalDate.now()))
                val validNumbers = parsedHeight != null && parsedHeight > 0.0 &&
                    parsedWeight != null && parsedWeight > 0.0
                val validGoal = when (goalMode) {
                    "lose" -> parsedTarget != null && parsedTarget > 0.0 && parsedWeight != null && parsedTarget < parsedWeight
                    "manual" -> parsedLimit != null && parsedLimit > 0
                    else -> true
                }
                if (!validDate || !validNumbers || !validGoal) {
                    validationMessage = when {
                        !validDate -> "Enter a valid date as YYYY-MM-DD, not in the future."
                        !validNumbers -> "Enter valid positive height and weight values."
                        else -> "Check the target weight or daily calorie target."
                    }
                    return@TextButton
                }
                onSave(
                    previewProfile.copy(
                        displayName = name.trim(),
                        dateOfBirth = birthDate?.toString() ?: user.dateOfBirth,
                        age = birthDate?.let { Period.between(it, LocalDate.now()).years } ?: user.age,
                        targetWeightKg = when (goalMode) {
                            "maintain" -> parsedWeight!!
                            "lose" -> parsedTarget!!
                            else -> user.targetWeightKg
                        },
                        calorieLimit = parsedLimit ?: user.calorieLimit,
                        sustainablePlan = goalMode != "manual"
                    )
                )
            }) { Text("Save") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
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
                    Text("$possessive BMR ${energy.bmr?.let { "$it kcal" } ?: "not estimated"} · TDEE ${energy.tdee?.let { "$it kcal" } ?: "not estimated"}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Activity ${energy.activityLabel} · daily goal ${goal?.let { "$it kcal" } ?: "not estimated"}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Simplified estimate based on available adult profile data and logged walks only; unlogged activity is unknown.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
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
            val recordedTime = if (test.timeEpochMillis == 0L) "" else
                java.time.Instant.ofEpochMilli(test.timeEpochMillis).atZone(java.time.ZoneId.systemDefault())
                    .toLocalTime().format(DateTimeFormatter.ofPattern("HH:mm"))
            SurfaceCard(color = if (normal) SurfaceLow else Color(0xFF3F121D)) {
                Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text(test.testName, fontWeight = FontWeight.SemiBold)
                        Text("${test.date}${recordedTime.takeIf { it.isNotBlank() }?.let { " · $it" }.orEmpty()}", style = MaterialTheme.typography.bodySmall)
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
    if (profileDialog) ProfileEditorDialog(
        user = user,
        energy = energy,
        onSave = { model.saveProfile(it); profileDialog = false },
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
    if (testDialog) BloodTestEntryDialog(
        onSave = { name, value, unit, min, max, dateTime ->
            model.addBloodTest(name, value, unit, min, max, dateTime)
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
                "BMR estimate: ${clinical.bmrKcal?.let { "$it kcal/day" } ?: "not calculated"} · ${clinical.formula ?: "no equation"} · ${clinical.referenceProfile}. No iron target or hormone-based reference range is inferred.",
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
private fun NutrientLine(label: String, amount: Double, reference: Double?, color: Color) {
    Column {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, color = color, fontWeight = FontWeight.SemiBold)
            Text(
                if (reference == null) "${amount.toInt()} g recorded" else "${amount.toInt()} / ${reference.toInt()} g",
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (reference != null) LinearProgressIndicator(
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
    onDismiss: () -> Unit,
    saveLabel: String = "Save",
    isSaveEnabled: (List<String>) -> Boolean = { true }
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
        confirmButton = { TextButton(enabled = isSaveEnabled(values), onClick = { onSave(values.toList()) }) { Text(saveLabel) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } }
    )
}
