# Claife

Claife is an offline-first personal health journal for nutrition, physical activity, medication, weight and clinical records. The Android app is built with Kotlin, Jetpack Compose Material 3, Room, Coroutines and Flow. The companion web app is an installable Progressive Web App (PWA).

## Android

The Android app includes a daily food diary, food search and barcode scanning, nutrition summaries, walking-energy estimates, weight history, medication reminders, blood-test records, profile-based metabolic estimates, shopping notes, and JSON/PDF exports.

Build and unit tests run automatically in GitHub Actions on pushes and pull requests. The debug APK is uploaded as the `claife-android-debug` workflow artifact.

To build locally with Android SDK 35 installed:

```sh
./gradlew testDebugUnitTest assembleDebug
```

## Web app

The PWA is in [`web/`](./web/). GitHub Actions publishes it to GitHub Pages when web files change. Enable **Settings → Pages → Build and deployment → GitHub Actions** in the repository to publish the first deployment. The service worker caches the app shell; browser data is stored locally on that device.

## Privacy and health information

Diary and profile data remain on the device. Barcode lookup contacts Open Food Facts when online; successfully imported food is saved locally. There is no account or cross-device synchronization.

Metabolic calculations and suggested reference profiles are estimates, not diagnoses or a substitute for advice from a qualified healthcare professional. Laboratory reference intervals vary; use the intervals supplied by the testing laboratory and review results with a clinician.
