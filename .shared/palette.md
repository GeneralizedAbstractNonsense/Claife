Per **Claife**, una palette **OLED / Material 3 Expressive** (con riferimento al brand *Cladar* e al suo viola vibrante `#A855F7` / rosa sbocciante) deve combinare il nero assoluto per risparmiare batteria e massimizzare il contrasto, con superfici tonali profonde e accenti cromatici netti che aiutino a distinguere rapidamente moduli molto diversi tra loro (nutrizione, farmaci, attività fisica, referti e utility).

### 1. Palette Principale (Core OLED & M3 Expressive)

| Ruolo Material 3 | Token | HEX | Utilizzo nell'app Claife |
| --- | --- | --- | --- |
| **Background / Surface** | `background` | `#000000` | Sfondo puro OLED della schermata principale e delle liste. |
| **Surface Container Low** | `surfaceContainerLow` | `#0E0C13` | Card base (cibi inseriti, note, voci lista della spesa). |
| **Surface Container** | `surfaceContainer` | `#171421` | Card in evidenza (riepilogo deficit calorico giornaliero, modali). |
| **Surface Container High** | `surfaceContainerHigh` | `#221D30` | Barra di navigazione inferiore, chip attivi, menu a tendina export. |
| **Primary (Brand Rose)** | `primary` | `#C084FC` | Azioni principali, progress bar obiettivo peso, pulsante scanner QR. |
| **On Primary** | `onPrimary` | `#2E004E` | Testo e icone sopra i pulsanti primari viola. |
| **Primary Container** | `primaryContainer` | `#4C1D95` | Pillole selezionate, badge "Obiettivo raggiunto", header ricettario. |
| **Secondary (Vital Teal)** | `secondary` | `#2DD4BF` | Camminata, consumo calorico attivo e misurazioni peso in calo. |
| **Tertiary (Warm Amber)** | `tertiary` | `#FBBF24` | Avvisi assunzione medicinali/vitamine, misurazioni "cucchiai speciali". |
| **Outline / Dividers** | `outlineVariant` | `#2E293D` | Bordi sottili delle card e griglie dei grafici senza appesantire. |

---

### 2. Accenti Semantici per i Moduli di Claife

In **M3 Expressive**, oltre ai 3 colori chiave, è fondamentale assegnare identità visive immediate alle sezioni ricche di dati:

* **Grafico Nutrienti (Macro):**
* **Proteine:** `#38BDF8` (Azzurro elettrico — alta leggibilità su `#000000`).
* **Carboidrati:** `#A855F7` (Viola firma del brand — coerente con l'identità visiva).
* **Grassi:** `#FB923C` (Arancio caldo).
* **Fibre / Micronutrienti:** `#4ADE80` (Verde menta brillante).


* **Salute, Medicinali & Analisi del Sangue:**
* **Promemoria Farmaci/Vitamine:** `#F472B6` (Rosa petalo — richiama il logo e si distingue dal rosso di errore).
* **Valori Analisi Fuori Range / Alert Clinici:** `#FB7185` (Corallo ad alto contrasto) su container `#3F121D`.
* **Valori nella Norma:** `#34D399` (Smeraldo OLED).


* **Utility (QR Scanner, Cucchiai Speciali, Export PDF/JSON):**
* **Badge & Azioni Rapide:** `#E9D5FF` (Lavanda chiarissimo) su container `#2A1E3D` per rendere immediata la lettura di unità di misura (es. *1 cucchiaino colmo*, *1 cucchiaio raso*) e dei periodi di export (settimanale, trimestrale, annuale).



---

### 3. Snippet Pronto per Jetpack Compose (`Color.kt`)

```kotlin
package com.claife.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.graphics.Color

// Core OLED & Expressive Brand Colors
val OledBlack = Color(0xFF000000)
val SurfaceLow = Color(0xFF0E0C13)
val SurfaceMid = Color(0xFF171421)
val SurfaceHigh = Color(0xFF221D30)
val SurfaceHighest = Color(0xFF2E2740)

val RosePrimary = Color(0xFFC084FC)
val OnRosePrimary = Color(0xFF2E004E)
val RoseContainer = Color(0xFF4C1D95)
val OnRoseContainer = Color(0xFFF3E8FF)

val ActivityTeal = Color(0xFF2DD4BF)
val OnActivityTeal = Color(0xFF003731)
val ActivityContainer = Color(0xFF0F3D37)

val MedsAmber = Color(0xFFFBBF24)
val OnMedsAmber = Color(0xFF3F2E00)
val MedsContainer = Color(0xFF453200)

val ClaifeOledColorScheme = darkColorScheme(
    primary = RosePrimary,
    onPrimary = OnRosePrimary,
    primaryContainer = RoseContainer,
    onPrimaryContainer = OnRoseContainer,
    secondary = ActivityTeal,
    onSecondary = OnActivityTeal,
    secondaryContainer = ActivityContainer,
    onSecondaryContainer = Color(0xFFCCFBF1),
    tertiary = MedsAmber,
    onTertiary = OnMedsAmber,
    tertiaryContainer = MedsContainer,
    onTertiaryContainer = Color(0xFFFEF3C7),
    background = OledBlack,
    onBackground = Color(0xFFF4F1F8),
    surface = OledBlack,
    onSurface = Color(0xFFF4F1F8),
    surfaceVariant = SurfaceMid,
    onSurfaceVariant = Color(0xFFC8C2D6),
    surfaceContainerLowest = OledBlack,
    surfaceContainerLow = SurfaceLow,
    surfaceContainer = SurfaceMid,
    surfaceContainerHigh = SurfaceHigh,
    surfaceContainerHighest = SurfaceHighest,
    outline = Color(0xFF938B9E),
    outlineVariant = Color(0xFF2E293D),
    error = Color(0xFFFB7185),
    onError = Color(0xFF4C0519),
    errorContainer = Color(0xFF3F121D),
    onErrorContainer = Color(0xFFFFE4E6)
)

// Colori Custom per Grafici e Moduli Specifici
object ClaifeExtendedColors {
    val ProteinBlue = Color(0xFF38BDF8)
    val CarbsPurple = Color(0xFFA855F7)
    val FatsOrange = Color(0xFFFB923C)
    val FiberGreen = Color(0xFF4ADE80)
    val PillPink = Color(0xFFF472B6)
    val SpoonLavender = Color(0xFFE9D5FF)
}

```

### Consigli di Applicazione Visiva

* **Zero ombre, solo tonalità e bordi:** Su schermo OLED puro (`#000000`), evita le ombre scure. Separa le card (es. *Lista cibi* vs *Camminata*) usando `SurfaceLow` (`#0E0C13`) con un bordo sottile da `1.dp` in `outlineVariant` (`#2E293D`).
* **Gerarchia espressiva nei numeri:** Usa `RosePrimary` (`#C084FC`) per le calorie rimanenti al deficit, `ActivityTeal` (`#2DD4BF`) per le calorie bruciate camminando e `MedsAmber` (`#FBBF24`) per i dosaggi in cucchiai speciali o le pillole da assumere.

Vuoi che prepari anche una bozza della schermata principale (Dashboard) o del selettore per i cucchiai speciali e l'export usando questa palette?