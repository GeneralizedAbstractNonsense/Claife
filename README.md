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

The app includes date navigation, a daily food diary, food search and barcode scanning, ingredient-based recipes, daily and weekly/monthly/yearly nutrient summaries, walking-energy estimates, optional period tracking, weight history, medication reminders, dated blood-test records, profile estimates, dietary preferences and allergen notes, shopping notes, and PDF/JSON exports. Profile supports vegetarian and vegan food tracking and self-reported blood group/allergies. The PDF is a personal report for discussion with a clinician, not an official medical record. Android saves it to Downloads; the web app opens a print view. “Export full backup” creates a JSON file with the profile, saved history, and custom ideal food profiles, and JSON import replaces the current on-device data after confirmation. First-run setup supports step-by-step profile entry or backup import. On upgrade, existing Room data is migrated into the WebView store once; the Room database is retained as the source for that migration.

Web domain tests, Android unit tests, and APK builds run automatically in GitHub Actions on pushes and pull requests. The debug APK is uploaded as the `claife-android-debug` workflow artifact.

## Web app

The shared web interface is in [`web/`](./web/). GitHub Actions publishes it to GitHub Pages when web files change. Enable **Settings → Pages → Build and deployment → GitHub Actions** in the repository to publish the first deployment. The app needs HTTPS for installation. Its manifest supplies 192 px and 512 px icons; the service worker caches the app shell after an online visit. Profile and diary data are stored locally in that browser/device and are not synchronized between devices. Barcode scanning accepts the formats supported by the browser; Android uses its native scanner. Lookup uses Open Food Facts when online. If a product cannot be found or the device is offline, the scanned GTIN is carried into manual food entry and the saved record is available locally. No public catalog can guarantee every product worldwide. Recheck product labels: Open Food Facts is community-contributed and does not guarantee data accuracy or completeness.

### Installation

- **iPhone/iPad:** Open the HTTPS site in Safari, tap **Share → Add to Home Screen**, then confirm. Other iOS browsers may provide a similar action, but availability varies by browser/iOS version; Safari is the recommended path.
- **Chrome/Edge and supported Android browsers:** Use the in-app install button when offered, or the browser menu’s **Install app / Add to Home screen** action.
- **Firefox:** Installation support depends on operating system and Firefox version. Firefox on iOS uses Apple's web engine and may not expose the same install UI as Safari; Firefox desktop does not provide a consistent native PWA install flow on every platform. The site remains usable as a website.

An installed web app is not a native iOS/Android app, and offline operation applies to the cached app shell and data already saved on that device. Camera barcode scanning requires browser camera permission and a supported secure context; package lookup still requires a network connection.

## User experience

The visual system uses a softened charcoal-and-violet palette, system typography, restrained translucent navigation, a floating mobile tab bar and a persistent desktop sidebar. Content surfaces stay understated, with spacing and safe areas adapting to the device; this applies current Apple HIG principles to a web UI rather than claiming native iOS 27 or macOS 27 compliance.

The interface uses a vertical mobile layout, wrapped controls, large touch targets, visible keyboard focus, safe-area spacing, full-screen food browsing and editing, and a multi-column desktop layout. The home calendar focuses on a seven-day window around the selected date, and diary entries are grouped by meal with progressive disclosure; entries can be reviewed and adjusted in place. Age is derived on-device from the date of birth; age-only legacy backups remain usable for estimates until a date of birth is added. Changing maintain, gradual-loss or manual calorie goals updates the estimate/target immediately, where enough profile information is available. Period tracking is optional, reports recorded intervals, and offers a rough next-period date window only after at least three recorded starts; irregular or stale records may make estimates especially inaccurate. It does not assess ovulation, fertility or contraception safety. Profile also shows a non-diagnostic guide to discussion topics based on the recorded adult age and dietary pattern, nutrition-log completeness, and results compared only with the laboratory ranges entered by the user. These choices adapt Apple's [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)—including [design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles), [layout](https://developer.apple.com/design/human-interface-guidelines/layout), [accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), [tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), and [designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)—to a responsive web UI. The HIG is platform guidance, not an iOS 27-specific compliance checklist. No participant-based usability study or on-device Safari/Firefox test has been conducted.

The food browser opens as a full-screen, searchable view grouped by category; ideal food profiles can be added directly to the diary, and custom profiles can be created or edited without changing the USDA catalog. The food editor filters ideal-group options to its selected category. Saved foods have editable category and icon metadata, an Open Food Facts link, and can be deleted without removing existing diary entries or recipe ingredients. Profile calculates BMI from the recorded height and weight; adult reference bands are not applied to minors. For adult weight-loss goals, the projected date is a linear estimate based on the current calorie deficit and approximately 7,700 kcal per kg. Walk duration defaults to 12 minutes per kilometre when omitted, with a user-editable 0.5% slope estimate for urban routes; neither value is a route measurement.

The Android APK identifies its WebView and forces open HTML dialogs to fill that WebView's viewport independently of CSS breakpoints, including food and walking forms. Food entry also supports a meal workflow: select the meal and shared start/end times, add several saved foods or recipes with quantities, and save them together. Profile allergy details are collapsible, BMI opens an explanation of adult screening ranges and limitations, shopping items can be checked, removed or cleared when purchased, and report exports omit fields without recorded values. Nutrition, profile and food-category pictograms are custom colored SVGs rather than emoji.

### Replaceable Android HTML

The Android app can load a single-file offline interface without rebuilding the APK for each HTML edit. Use [`web/claife-standalone.html`](./web/claife-standalone.html) as the editable file: it contains the app markup, styles and JavaScript inline. In Android, open **Tools → App HTML → Choose HTML file** and select the edited file. The app copies it into private storage (up to 5 MB) and serves it from the same WebView origin, so the existing diary and profile data remain available. **Only import files you trust:** custom HTML can access the diary data and Android features available to the app. **Restore built-in app** in the same section, or use Android Back to recover if a custom page is broken. This replaces the interface, not the native APK; adding new native Android capabilities still requires an APK update. To rebuild the standalone file from the maintained web sources, run `node scripts/build-standalone-html.js`.

Run the web calculation, report, backup and markup tests with Node.js:

```sh
node --test tests/web-domain.test.js tests/web-markup.test.js
```

## Privacy and health information

Diary and profile data remain on the device. Barcode lookup contacts Open Food Facts when online; imported product information is saved locally. There is no account or cross-device synchronization. Health information is sensitive; protect device access and export files accordingly.

**Claife is not a medical device, diagnostic tool, treatment planner, or official medical record. Its calculations are not clinically validated.** BMR uses an adult population equation only when the required information and an explicit Mifflin coefficient are available; an entered body-fat percentage selects the Katch–McArdle estimate. Gender identity, hormone therapy, chromosomes and intersex status are not used to infer an equation coefficient, laboratory interval, or nutrient requirement. The TDEE/calorie-goal figure is a simplified planning estimate (1.2 × estimated BMR plus average logged walking energy over seven days); it cannot account for unlogged activity, individual physiology, illness, pregnancy, recovery, or other relevant factors. Weight-loss estimates are not generated for users under 18; manually entered targets remain the user's responsibility and are not recommendations. BMI is a screening measure, not a diagnosis, and adult reference bands are not applied to minors. The weight-goal date uses a linear 7,700 kcal/kg approximation; actual weight change is not linear and can differ substantially. A walking-energy calculation is an approximation, not an activity measurement; omitted duration/slope use editable planning defaults rather than recorded route data.

Nutrient totals sum only recorded values and show how many food records contain each value; missing data is not treated as zero. They are not adequacy/deficiency tests or personalized targets. The profile discussion guide may surface B12 and iron topics for adults with a vegan or vegetarian pattern and B12 for adults aged 50 or over; it does not estimate a blood level, infer a deficiency/excess, or prescribe a test. It does not use gender identity, blood group, or hormone use to generate test suggestions. Food labels and Open Food Facts may be incomplete; allergen matching is only a warning and cannot establish that food is safe. Always verify the package and consult a qualified professional about allergies or dietary needs. Blood group is self-reported reference information only; confirm it with medical records and never use Claife for transfusion decisions.

Blood-test records preserve the date/time, units and reference interval entered from the testing laboratory. The app does not infer a “normal” range from sex, hormones or identity. Out-of-range comparisons are simple comparisons to that entered interval, not a diagnosis. Period interval estimates use only the median and range of recent user-recorded start dates; they are not clinically validated and must not be used for contraception or medical decisions. The app has not undergone clinical validation, regulatory assessment, or a participant-based study. Do not rely on it for urgent decisions; discuss health questions with a licensed clinician.

## Medical and calculation references

- Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. “A new predictive equation for resting energy expenditure in healthy individuals.” *American Journal of Clinical Nutrition*. 1990;51(2):241–247. [doi:10.1093/ajcn/51.2.241](https://doi.org/10.1093/ajcn/51.2.241). Source for the adult Mifflin–St Jeor equation; this paper does not validate Claife's use for any individual.
- McArdle WD, Katch FI, Katch VL. *Exercise Physiology: Energy, Nutrition, and Human Performance*. Lea & Febiger; 1981. Commonly cited source for the Katch–McArdle lean-body-mass equation; Claife's implementation is an estimate.
- American College of Sports Medicine. *ACSM’s Guidelines for Exercise Testing and Prescription*. 11th ed. Wolters Kluwer; 2021. [ACSM publication information](https://www.acsm.org/education-resources/books/guidelines-exercise-testing-prescription). Exercise-estimation context only; Claife's simplified walking estimate is not a measurement.
- European Food Safety Authority. [Dietary reference values](https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values). EFSA explains that population reference values are not individualized nutrient goals and that needs vary by multiple factors.
- U.S. Department of Agriculture. [FoodData Central datasets](https://fdc.nal.usda.gov/download-datasets/). The additional generic cereal, bread, crêpe, and lasagna profiles use FNDDS 2021–2023 records; the cozonac and kürtőskalács labels clearly identify generic bread profiles rather than product-specific measurements.
- U.S. Department of Agriculture. [FoodData Central datasets](https://fdc.nal.usda.gov/download-datasets/). Default produce portions use the matching SR Legacy `food_portion.csv` records; packaged-food servings are used only when supplied by the product record or entered from its package.
- U.S. National Institutes of Health, Office of Dietary Supplements. [Vitamin B12](https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/) and [Iron](https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/) fact sheets. General context for discussion prompts only; they do not establish an individual testing need or diagnosis.
- UK National Health Service. [The vegan diet](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-vegan-diet/). General meal-planning information, including nutrients that may need attention; not a personalized prescription.
- UK National Health Service. [Periods](https://www.nhs.uk/conditions/periods/). General information about variation in menstrual cycle timing and bleeding; Claife uses no NHS-derived prediction formula.
- World Health Organization. [Physical activity](https://www.who.int/news-room/fact-sheets/detail/physical-activity). WHO defines activity broadly (including transport, work, domestic activities and recreation); Claife's walking log cannot classify a person's overall activity.
- Coleman E, Radix AE, Bouman WP, et al. “Standards of Care for the Health of Transgender and Gender Diverse People, Version 8.” *International Journal of Transgender Health*. 2022;23(S1):S1–S259. [doi:10.1080/26895269.2022.2100644](https://doi.org/10.1080/26895269.2022.2100644).
- Hembree WC, Cohen-Kettenis PT, Gooren L, et al. “Endocrine Treatment of Gender-Dysphoric/Gender-Incongruent Persons: An Endocrine Society Clinical Practice Guideline.” *Journal of Clinical Endocrinology & Metabolism*. 2017;102(11):3869–3903. [doi:10.1210/jc.2017-01658](https://doi.org/10.1210/jc.2017-01658). These gender-affirming-care sources inform inclusive context only; they do not supply a Claife BMR-transition or hormone-based reference-range formula.
- Open Food Facts. [API documentation](https://openfoodfacts.github.io/openfoodfacts-server/api/). Its documentation states product data is user-contributed and does not guarantee accuracy or completeness; barcode values must be checked against the package.
- Apple. [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/). Platform design guidance; not a health-safety standard or version-specific iOS 27 checklist.
- MDN. [Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable). Browser installation requirements and variation by browser/platform.

These references provide background, not evidence that Claife is clinically safe or validated. No cited source endorses Claife's TDEE multiplier, weight-loss deficit, allergy matching, or cycle calculations as an individualized clinical method.
