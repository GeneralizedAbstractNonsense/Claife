<p align="center">
  <img src="app/src/main/res/drawable-nodpi/ic_claife.png" width="120" height="120" alt="Logo">
</p>

<h1 align="center">Claife</h1>

<p align="center">
  <strong>All you need, where it should be.</strong>
</p>

Claife is a personal health journal for nutrition, physical activity, medication, weight and clinical records. The Android app is built with Kotlin, Jetpack Compose Material 3, Room, Coroutines and Flow. The companion web app is an installable Progressive Web App (PWA).

<p align="center">
  <a href="https://generalizedabstractnonsense.github.io/Claife/">Website</a> ·
  <a href="https://github.com/GeneralizedAbstractNonsense/Claife/releases/latest">Latest release</a> ·
  <a href="https://github.com/GeneralizedAbstractNonsense/Claife/issues">Issues</a>
</p>
<div align="center">
    <img alt="GitHub Release" src="https://img.shields.io/github/v/release/GeneralizedAbstractNonsense/Claife?display_name=release">
    <img alt="License" src="https://img.shields.io/github/license/GeneralizedAbstractNonsense/Claife">
    <img alt="Platforms" src="https://img.shields.io/badge/platform-Android%20%7C%20Web-2ea44f">
</div>

## Android

The Android app includes date navigation, a daily food diary, food search and barcode scanning, ingredient-based recipes, nutrition summaries, walking-energy estimates, weight history, medication reminders, dated blood-test records, profile-based metabolic estimates, shopping notes, and JSON/PDF exports. First-run setup supports step-by-step profile entry or importing an existing JSON backup.

Build and unit tests run automatically in GitHub Actions on pushes and pull requests. The debug APK is uploaded as the `claife-android-debug` workflow artifact.

To build locally with Android SDK 35 installed:

```sh
./gradlew testDebugUnitTest assembleDebug
```

## Web app

The PWA is in [`web/`](./web/). GitHub Actions publishes it to GitHub Pages when web files change. Enable **Settings → Pages → Build and deployment → GitHub Actions** in the repository to publish the first deployment. The service worker caches the app shell; browser data is stored locally on that device.

## Privacy and health information

Diary and profile data remain on the device. Barcode lookup contacts Open Food Facts when online; successfully imported food is saved locally. There is no account or cross-device synchronization.

Metabolic calculations and suggested reference profiles are estimates, not diagnoses or a substitute for advice from a qualified healthcare professional. The hormone-related transition used by Claife is a product heuristic, not a formula prescribed by the cited gender-affirming-care guidelines. Laboratory reference intervals vary; use the intervals supplied by the testing laboratory and review results with a clinician.

## Medical and calculation references

- Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. “A new predictive equation for resting energy expenditure in healthy individuals.” *American Journal of Clinical Nutrition*. 1990;51(2):241–247. [doi:10.1093/ajcn/51.2.241](https://doi.org/10.1093/ajcn/51.2.241). Source for the Mifflin–St Jeor equation.
- McArdle WD, Katch FI, Katch VL. *Exercise Physiology: Energy, Nutrition, and Human Performance*. Lea & Febiger; 1981. Source commonly cited for the Katch–McArdle lean-body-mass estimate.
- American College of Sports Medicine. *ACSM’s Guidelines for Exercise Testing and Prescription*. 11th ed. Wolters Kluwer; 2021. Reference for exercise testing and walking-energy estimation context; Claife’s simplified walking calculation is an estimate.
- Coleman E, Radix AE, Bouman WP, et al. “Standards of Care for the Health of Transgender and Gender Diverse People, Version 8.” *International Journal of Transgender Health*. 2022;23(S1):S1–S259. [doi:10.1080/26895269.2022.2100644](https://doi.org/10.1080/26895269.2022.2100644).
- Hembree WC, Cohen-Kettenis PT, Gooren L, et al. “Endocrine Treatment of Gender-Dysphoric/Gender-Incongruent Persons: An Endocrine Society Clinical Practice Guideline.” *Journal of Clinical Endocrinology & Metabolism*. 2017;102(11):3869–3903. [doi:10.1210/jc.2017-01658](https://doi.org/10.1210/jc.2017-01658).

The WPATH and Endocrine Society documents inform clinical context and caution, not Claife’s exact BMR offsets, six-month interpolation, nutrient targets, or laboratory ranges. Those app estimates are not validated clinical guidance. Blood-test entries retain the user-entered interval from the testing laboratory rather than substituting generic ranges.
