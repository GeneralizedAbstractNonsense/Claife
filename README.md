<p align="center">
  <img src="app/src/main/res/drawable-nodpi/ic_claife.png" width="120" height="120" alt="Logo">
</p>

<h1 align="center">Claife</h1>

<p align="center">
  <strong>All you need, where it should be.</strong>
</p>

Claife is a personal health journal for nutrition, physical activity, medication, weight and clinical records. The Android app embeds the local HTML, CSS and JavaScript interface in a WebView, so the app shell works offline without downloading web assets. Kotlin and Room provide native barcode scanning, backup handling and legacy data migration. The same interface is also an installable Progressive Web App (PWA).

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

The app includes date navigation, a daily food diary, food search and barcode scanning, ingredient-based recipes, daily and period nutrition summaries, walking-energy estimates, optional cycle tracking, weight history, medication reminders, dated blood-test records, profile-based metabolic estimates, shopping notes, and PDF/JSON exports. The Profile screen creates a date-range medical PDF report; Android saves it to Downloads, while the web app opens a print view that can be saved as PDF. “Export full backup” creates a separate JSON file containing the profile and all saved history without a date filter. First-run setup supports step-by-step profile entry or importing an existing JSON backup. On upgrade, existing Room data is migrated into the WebView store once; the Room database is retained as the source for that migration.

Web domain tests, Android unit tests, and APK builds run automatically in GitHub Actions on pushes and pull requests. The debug APK is uploaded as the `claife-android-debug` workflow artifact.

To build locally with Android SDK 35 installed:

```sh
./gradlew testDebugUnitTest assembleDebug
```

## Web app

The shared web interface is in [`web/`](./web/). GitHub Actions publishes it to GitHub Pages when web files change. Enable **Settings → Pages → Build and deployment → GitHub Actions** in the repository to publish the first deployment. The service worker caches the app shell; browser data is stored locally on that device. Barcode lookup needs an internet connection, but manually entered foods, recipes and saved data remain available offline.

## User experience

The interface uses a vertically stacked layout, wrapped controls, 44 px minimum touch targets, visible keyboard focus, safe-area spacing and full-screen mobile dialogs with back/close and swipe dismissal. The date strip supports browsing past and future days without a fixed endpoint. Cycle tracking is reachable from Home and Profile; it reports only intervals and durations calculated from dates the person recorded, distinguishes “not recorded” from “no bleeding,” and does not predict periods or fertility. These choices adapt the current, platform-wide Apple [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/), including [design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles), [layout](https://developer.apple.com/design/human-interface-guidelines/layout), [accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), and [tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), to a responsive web UI. The HIG is guidance, not a version-specific iOS 27 conformance checklist. No participant-based user study has been conducted.

Run the web calculation, report, backup and markup tests with Node.js:

```sh
node --test tests/web-domain.test.js tests/web-markup.test.js
```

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
