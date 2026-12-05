package com.claife

import android.content.ContentValues
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import com.claife.ui.BarcodeScannerDialog
import com.claife.ui.ClaifeViewModel
import java.io.ByteArrayOutputStream
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.File
import java.io.IOException

class MainActivity : androidx.activity.ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var claifeViewModel: ClaifeViewModel
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var scannerVisible by mutableStateOf(false)

    private val fileChooserLauncher = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        filePathCallback?.onReceiveValue(if (uri == null) null else arrayOf(uri))
        filePathCallback = null
    }

    private val cameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) scannerVisible = true else notifyScannerUnavailable()
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        claifeViewModel = ViewModelProvider(this)[ClaifeViewModel::class.java]
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            addJavascriptInterface(WebAppBridge(), "AndroidBridge")
            webViewClient = object : WebViewClientCompat() {
                override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest) =
                    assetLoader.shouldInterceptRequest(request.url)

                override fun onPageFinished(view: WebView?, url: String?) {
                    if (url == APP_URL) migrateLegacyDataOnce()
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    callback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    if (callback == null) return false
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = callback
                    fileChooserLauncher.launch(arrayOf("application/json"))
                    return true
                }
            }
        }

        setContent {
            Box(Modifier.fillMaxSize()) {
                AndroidView(factory = { webView }, modifier = Modifier.fillMaxSize())
                if (scannerVisible) {
                    BarcodeScannerDialog(
                        onBarcode = { barcode ->
                            scannerVisible = false
                            webView.evaluateJavascript(
                                "window.claifeReceiveBarcode?.(${JSONObject.quote(barcode)})",
                                null
                            )
                        },
                        onCameraError = { message ->
                            Toast.makeText(this@MainActivity, message, Toast.LENGTH_SHORT).show()
                        },
                        onDismiss = { scannerVisible = false }
                    )
                }
            }
        }
        webView.loadUrl(APP_URL)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (scannerVisible) {
                    scannerVisible = false
                    return
                }
                webView.evaluateJavascript("window.claifeHandleBack?.() === true") { handled ->
                    if (handled != "true") finish()
                }
            }
        })
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.removeJavascriptInterface("AndroidBridge")
            webView.stopLoading()
            webView.destroy()
        }
        super.onDestroy()
    }

    private fun migrateLegacyDataOnce() {
        val preferences = getSharedPreferences(PREFERENCES_NAME, MODE_PRIVATE)
        if (preferences.getBoolean(LEGACY_MIGRATION_DONE, false)) return

        lifecycleScope.launch {
            val backup = claifeViewModel.legacyBackupJson()
            if (backup == null) {
                preferences.edit().putBoolean(LEGACY_MIGRATION_DONE, true).apply()
                return@launch
            }
            webView.evaluateJavascript(
                "window.claifeImportLegacyBackup?.(${JSONObject.quote(backup)})"
            ) { imported ->
                if (imported == "true") {
                    preferences.edit().putBoolean(LEGACY_MIGRATION_DONE, true).apply()
                }
            }
        }
    }

    private fun requestBarcodeScan() {
        if (androidx.core.content.ContextCompat.checkSelfPermission(
                this,
                android.Manifest.permission.CAMERA
            ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        ) {
            scannerVisible = true
        } else {
            cameraPermissionLauncher.launch(android.Manifest.permission.CAMERA)
        }
    }

    private fun notifyScannerUnavailable() {
        webView.evaluateJavascript("window.claifeScannerUnavailable?.()") {}
    }

    private inner class WebAppBridge {
        @JavascriptInterface
        fun scanBarcode() {
            runOnUiThread(::requestBarcodeScan)
        }

        @JavascriptInterface
        fun saveJson(contents: String, requestedName: String) {
            runOnUiThread {
                try {
                    val fileName = requestedName.replace(Regex("[\\\\/:*?\"<>|]"), "_")
                        .ifBlank { "claife-export.json" }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val values = ContentValues().apply {
                            put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
                            put(MediaStore.MediaColumns.MIME_TYPE, "application/json")
                            put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                        }
                        val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                            ?: throw IOException("Could not create the backup file.")
                        contentResolver.openOutputStream(uri)?.bufferedWriter()?.use { it.write(contents) }
                            ?: throw IOException("Could not write the backup file.")
                    } else {
                        val directory = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
                            ?: throw IOException("Downloads storage is unavailable.")
                        File(directory, fileName).writeText(contents)
                    }
                    Toast.makeText(this@MainActivity, "Backup saved to Downloads.", Toast.LENGTH_LONG).show()
                } catch (error: IOException) {
                    Toast.makeText(this@MainActivity, error.message ?: "Could not save the backup.", Toast.LENGTH_LONG).show()
                } catch (error: SecurityException) {
                    Toast.makeText(this@MainActivity, "Storage permission is required to save the backup.", Toast.LENGTH_LONG).show()
                }
            }
        }

        @JavascriptInterface
        fun savePdf(reportJson: String, requestedName: String) {
            lifecycleScope.launch(Dispatchers.IO) {
                val message = try {
                    val report = JSONObject(reportJson)
                    val pdfBytes = createReportPdf(report)
                    val fileName = requestedName.replace(Regex("[\\\\/:*?\"<>|]"), "_")
                        .ifBlank { "claife-report.pdf" }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val values = ContentValues().apply {
                            put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
                            put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf")
                            put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                        }
                        val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                            ?: throw IOException("Could not create the medical report.")
                        try {
                            contentResolver.openOutputStream(uri)?.use { it.write(pdfBytes) }
                                ?: throw IOException("Could not write the medical report.")
                        } catch (error: IOException) {
                            contentResolver.delete(uri, null, null)
                            throw error
                        }
                    } else {
                        val directory = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
                            ?: throw IOException("Downloads storage is unavailable.")
                        File(directory, fileName).writeBytes(pdfBytes)
                    }
                    "Medical report saved to Downloads."
                } catch (error: JSONException) {
                    "The medical report data is invalid."
                } catch (error: IOException) {
                    error.message ?: "Could not save the medical report."
                } catch (error: SecurityException) {
                    "Android denied access to save the medical report."
                }
                withContext(Dispatchers.Main) {
                    Toast.makeText(this@MainActivity, message, Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun createReportPdf(report: JSONObject): ByteArray {
        val sections = report.optJSONArray("sections")
            ?: throw JSONException("Medical report sections are missing.")
        val document = PdfDocument()
        try {
            val output = ByteArrayOutputStream()
            val pageWidth = 595
            val pageHeight = 842
            val margin = 42f
            val bottom = pageHeight - 48f
            val bodyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = android.graphics.Color.rgb(35, 32, 42)
                textSize = 10f
                typeface = Typeface.create("sans-serif", Typeface.NORMAL)
            }
            val titlePaint = Paint(bodyPaint).apply {
                color = android.graphics.Color.rgb(76, 29, 149)
                textSize = 21f
                typeface = Typeface.create("sans-serif", Typeface.BOLD)
            }
            val headingPaint = Paint(bodyPaint).apply {
                color = android.graphics.Color.rgb(76, 29, 149)
                textSize = 13f
                typeface = Typeface.create("sans-serif", Typeface.BOLD)
            }
            val metaPaint = Paint(bodyPaint).apply {
                color = android.graphics.Color.DKGRAY
                textSize = 9f
            }
            var pageNumber = 0
            var page: PdfDocument.Page? = null
            var y = 0f

            fun startPage() {
                pageNumber++
                page = document.startPage(
                    PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create()
                )
                y = 48f
                if (pageNumber > 1) {
                    page?.canvas?.drawText("${report.optString("title", "Claife health report")} (continued)", margin, y, headingPaint)
                    y += 24f
                }
            }

            fun finishPage() {
                val current = page ?: return
                val footerPaint = Paint(metaPaint)
                current.canvas.drawText("Claife · Personal health report · Page $pageNumber", margin, pageHeight - 24f, footerPaint)
                document.finishPage(current)
                page = null
            }

            fun addLine(text: String, paint: Paint, indent: Float = 0f) {
                val lines = wrapPdfText(text, paint, pageWidth - margin * 2 - indent)
                for (line in lines) {
                    if (y + paint.textSize + 6f > bottom) {
                        finishPage()
                        startPage()
                    }
                    page?.canvas?.drawText(line, margin + indent, y + paint.textSize, paint)
                    y += paint.textSize + 6f
                }
            }

            startPage()
            addLine(report.optString("title", "Claife health report"), titlePaint)
            addLine("Period: ${report.optString("fromDate")} – ${report.optString("toDate")}", metaPaint)
            addLine("Generated: ${report.optString("generatedAt")}", metaPaint)
            y += 8f
            for (index in 0 until sections.length()) {
                val section = sections.optJSONObject(index) ?: continue
                if (y + 22f > bottom) {
                    finishPage()
                    startPage()
                }
                y += 6f
                addLine(section.optString("title", "Records"), headingPaint)
                val lines: JSONArray = section.optJSONArray("lines") ?: JSONArray()
                for (lineIndex in 0 until lines.length()) {
                    addLine("• ${lines.optString(lineIndex)}", bodyPaint)
                }
            }
            finishPage()
            document.writeTo(output)
            return output.toByteArray()
        } finally {
            document.close()
        }
    }

    private fun wrapPdfText(text: String, paint: Paint, maxWidth: Float): List<String> {
        var remaining = text.replace(Regex("\\s+"), " ").trim()
        if (remaining.isEmpty()) return listOf("")
        val wrapped = mutableListOf<String>()
        while (remaining.isNotEmpty()) {
            var count = paint.breakText(remaining, true, maxWidth, null)
            if (count <= 0) count = 1
            if (count < remaining.length) {
                val space = remaining.lastIndexOf(' ', count - 1)
                if (space > 0) count = space
            }
            wrapped += remaining.substring(0, count).trim()
            remaining = remaining.substring(count).trimStart()
        }
        return wrapped
    }

    private companion object {
        const val APP_URL = "https://appassets.androidplatform.net/assets/index.html"
        const val PREFERENCES_NAME = "claife_web_migration"
        const val LEGACY_MIGRATION_DONE = "room_to_webview_done"
    }
}
