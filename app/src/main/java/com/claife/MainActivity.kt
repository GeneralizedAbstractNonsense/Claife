package com.claife

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.lifecycle.viewmodel.compose.viewModel
import com.claife.ui.ClaifeApp
import com.claife.ui.ClaifeViewModel
import com.claife.ui.theme.ClaifeTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            ClaifeTheme {
                val model: ClaifeViewModel = viewModel()
                ClaifeApp(model)
            }
        }
    }
}
