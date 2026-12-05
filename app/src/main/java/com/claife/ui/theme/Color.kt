package com.claife.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.graphics.Color

val OledBlack = Color(0xFF000000)
val SurfaceLow = Color(0xFF0E0C13)
val SurfaceMid = Color(0xFF171421)
val SurfaceHigh = Color(0xFF221D30)
val SurfaceHighest = Color(0xFF2E2740)
val RosePrimary = Color(0xFFC084FC)
val OnRosePrimary = Color(0xFF2E004E)
val RoseContainer = Color(0xFF4C1D95)
val ActivityTeal = Color(0xFF2DD4BF)
val ActivityContainer = Color(0xFF0F3D37)
val MedsAmber = Color(0xFFFBBF24)
val OutlineVariant = Color(0xFF2E293D)
val ProteinBlue = Color(0xFF38BDF8)
val CarbsPurple = Color(0xFFA855F7)
val FatsOrange = Color(0xFFFB923C)
val FiberGreen = Color(0xFF4ADE80)
val PillPink = Color(0xFFF472B6)
val ClinicalError = Color(0xFFFB7185)
val ClinicalNormal = Color(0xFF34D399)

val ClaifeOledColorScheme = darkColorScheme(
    primary = RosePrimary,
    onPrimary = OnRosePrimary,
    primaryContainer = RoseContainer,
    onPrimaryContainer = Color(0xFFF3E8FF),
    secondary = ActivityTeal,
    onSecondary = Color(0xFF003731),
    secondaryContainer = ActivityContainer,
    onSecondaryContainer = Color(0xFFCCFBF1),
    tertiary = MedsAmber,
    onTertiary = Color(0xFF3F2E00),
    tertiaryContainer = Color(0xFF453200),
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
    outlineVariant = OutlineVariant,
    error = ClinicalError,
    onError = Color(0xFF4C0519),
    errorContainer = Color(0xFF3F121D),
    onErrorContainer = Color(0xFFFFE4E6)
)
