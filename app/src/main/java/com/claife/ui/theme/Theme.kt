package com.claife.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable

@Composable
fun ClaifeTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = ClaifeOledColorScheme,
        content = content
    )
}
