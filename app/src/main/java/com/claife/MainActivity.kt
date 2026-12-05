package com.claife

import android.content.ContentValues
import android.content.DialogInterface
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
import java.io.FileOutputStream
import java.io.IOException
import java.nio.charset.StandardCharsets
import java.nio.file.Files
import java.nio.file.StandardCopyOption

class MainActivity : androidx.activity.ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var claifeViewModel: ClaifeViewModel
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var scannerVisible by mutableStateOf(false)

    private val fileChooserLauncher = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        filePathCallback?.onReceiveValue(if (uri == null) null else arrayOf(uri))
        filePathCallback = null
    }

    private val customHtmlPickerLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri != null) importCustomHtml(uri)
        }

    private val cameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) scannerVisible = true else notifyScannerUnavailable()
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        claifeViewModel = ViewModelProvider(this)[ClaifeViewModel::class.java]
        val customHtmlDirectory = customHtmlDirectory()
        if (!customHtmlDirectory.isDirectory && !customHtmlDirectory.mkdirs()) {
            throw IOException("Could not create the custom HTML storage directory.")
        }
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler(
                "/custom/",
                WebViewAssetLoader.InternalStoragePathHandler(this, customHtmlDirectory)
            )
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
                    if (url == APP_URL || url == CUSTOM_HTML_URL) migrateLegacyDataOnce()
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
        webView.loadUrl(activeAppUrl())

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (scannerVisible) {
                    scannerVisible = false
                    return
                }
                webView.evaluateJavascript("window.claifeHandleBack?.() === true") { handled ->
                    if (handled == "true") return@evaluateJavascript
                    if (isCustomHtmlActive()) showCustomHtmlRecoveryDialog() else finish()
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

    private fun customHtmlDirectory() = File(filesDir, CUSTOM_HTML_DIRECTORY)

    private fun isCustomHtmlActive(): Boolean =
        getSharedPreferences(PREFERENCES_NAME, MODE_PRIVATE)
            .getBoolean(CUSTOM_HTML_ENABLED, false) &&
            File(customHtmlDirectory(), CUSTOM_HTML_FILE).isFile

    private fun activeAppUrl(): String {
        if (isCustomHtmlActive()) return CUSTOM_HTML_URL
        getSharedPreferences(PREFERENCES_NAME, MODE_PRIVATE)
            .edit()
            .remove(CUSTOM_HTML_ENABLED)
            .apply()
        return APP_URL
    }

    private fun importCustomHtml(uri: Uri) {
        val directory = customHtmlDirectory()
        val destination = File(directory, CUSTOM_HTML_FILE)
        val temporary = File(directory, "$CUSTOM_HTML_FILE.tmp")
        try {
            if (!directory.isDirectory && !directory.mkdirs()) {
                throw IOException("Could not create the custom HTML storage directory.")
            }
            val input = contentResolver.openInputStream(uri)
                ?: throw IOException("Could not open the selected HTML file.")
            input.use { source ->
                FileOutputStream(temporary).use { output ->
                    val buffer = ByteArray(8192)
                    var totalBytes = 0L
                    while (true) {
                        val count = source.read(buffer)
                        if (count < 0) break
                        totalBytes += count
                        if (totalBytes > MAX_CUSTOM_HTML_BYTES) {
                            throw IOException("The HTML file must be smaller than 5 MB.")
                        }
                        output.write(buffer, 0, count)
                    }
                }
            }
            if (temporary.length() == 0L) throw IOException("The selected HTML file is empty.")
            val header = ByteArray(2048)
            val headerLength = temporary.inputStream().use { it.read(header) }
            val headerText = String(header, 0, headerLength.coerceAtLeast(0), StandardCharsets.UTF_8)
                .trimStart('\uFEFF', ' ', '\t', '\r', '\n')
            if (!headerText.startsWith("<!doctype html", ignoreCase = true) &&
                !headerText.startsWith("<html", ignoreCase = true)
            ) {
                throw IOException("The selected file does not appear to be an HTML document.")
            }
            Files.move(
                temporary.toPath(),
                destination.toPath(),
                StandardCopyOption.REPLACE_EXISTING
            )
            getSharedPreferences(PREFERENCES_NAME, MODE_PRIVATE)
                .edit()
                .putBoolean(CUSTOM_HTML_ENABLED, true)
                .apply()
            webView.clearCache(true)
            webView.loadUrl(CUSTOM_HTML_URL)
            Toast.makeText(this, "Custom HTML loaded.", Toast.LENGTH_SHORT).show()
        } catch (error: IOException) {
            temporary.delete()
            Toast.makeText(this, error.message ?: "Could not load the HTML file.", Toast.LENGTH_LONG).show()
        } catch (error: SecurityException) {
            temporary.delete()
            Toast.makeText(this, "Android could not access the selected HTML file.", Toast.LENGTH_LONG).show()
        }
    }

    private fun restoreBundledApp() {
        getSharedPreferences(PREFERENCES_NAME, MODE_PRIVATE)
            .edit()
            .remove(CUSTOM_HTML_ENABLED)
            .apply()
        webView.clearCache(true)
        webView.loadUrl(APP_URL)
        Toast.makeText(this, "Built-in app restored.", Toast.LENGTH_SHORT).show()
    }

    private fun showCustomHtmlRecoveryDialog() {
        val actions = arrayOf("Choose another HTML file", "Restore built-in app", "Exit")
        android.app.AlertDialog.Builder(this)
            .setTitle("Custom HTML")
            .setMessage("The current page did not handle Back. Choose how to continue.")
            .setItems(actions) { _: DialogInterface, index: Int ->
                when (index) {
                    0 -> customHtmlPickerLauncher.launch(
                        arrayOf("text/html", "application/xhtml+xml", "text/plain")
                    )
                    1 -> restoreBundledApp()
                    else -> finish()
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private inner class WebAppBridge {
        @JavascriptInterface
        fun scanBarcode() {
            runOnUiThread(::requestBarcodeScan)
        }

        @JavascriptInterface
        fun chooseCustomHtmlFile() {
            runOnUiThread {
                customHtmlPickerLauncher.launch(
                    arrayOf("text/html", "application/xhtml+xml", "text/plain")
                )
            }
        }

        @JavascriptInterface
        fun isCustomHtmlActive(): Boolean = this@MainActivity.isCustomHtmlActive()

        @JavascriptInterface
        fun restoreBundledApp() {
            runOnUiThread(this@MainActivity::restoreBundledApp)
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
        const val CUSTOM_HTML_URL = "https://appassets.androidplatform.net/custom/index.html"
        const val CUSTOM_HTML_DIRECTORY = "replaceable-html"
        const val CUSTOM_HTML_FILE = "index.html"
        const val CUSTOM_HTML_ENABLED = "custom_html_enabled"
        const val MAX_CUSTOM_HTML_BYTES = 5L * 1024 * 1024
        const val PREFERENCES_NAME = "claife_web_migration"
        const val LEGACY_MIGRATION_DONE = "room_to_webview_done"
    }
}
