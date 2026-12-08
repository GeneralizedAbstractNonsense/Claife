const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildStandaloneHtml } = require("../scripts/build-standalone-html.js");

const html = fs.readFileSync("web/index.html", "utf8");
const app = fs.readFileSync("web/app.js", "utf8");

test("all static app ID lookups exist in the HTML shell", () => {
  const declared = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  const generated = new Set(["onboarding-clinical", "cycle-entry-form", "cycle-pain-value", "delete-cycle-entry"]);
  const queried = new Set([...app.matchAll(/\$\("#([^"]+)"\)|byId\("([^"]+)"\)/g)]
    .map(match => match[1] || match[2]));
  const missing = [...queried].filter(id => !declared.has(id) && !generated.has(id));
  assert.deepEqual(missing, [], `Missing markup IDs: ${missing.join(", ")}`);
});

test("offline shell loads domain logic before the app and caches both scripts", () => {
  assert.ok(html.indexOf('<script src="./domain.js"></script>') < html.indexOf('<script src="./app.js"></script>'));
  const serviceWorker = fs.readFileSync("web/sw.js", "utf8");
  assert.match(serviceWorker, /"\.\/domain\.js"/);
  assert.ok(html.indexOf('<script src="./food-groups.js"></script>') < html.indexOf('<script src="./app.js"></script>'));
  assert.match(serviceWorker, /"\.\/food-groups\.js"/);
  assert.match(serviceWorker, /"\.\/app\.js"/);
  assert.match(serviceWorker, /"\.\/icon-192\.png"/);
  assert.match(serviceWorker, /"\.\/apple-touch-icon\.png"/);
  assert.match(serviceWorker, /claife-web-v19/);
  assert.match(serviceWorker, /event\.request\.mode === "navigate"/);
});

test("PWA manifest has Chromium icon sizes and Apple touch icon metadata", () => {
  const manifest = JSON.parse(fs.readFileSync("web/manifest.webmanifest", "utf8"));
  const iconSizes = new Set(manifest.icons.flatMap(icon => icon.sizes.split(/\s+/)));
  assert.ok(iconSizes.has("192x192"));
  assert.ok(iconSizes.has("512x512"));
  assert.match(html, /rel="apple-touch-icon" sizes="180x180"/);
  assert.match(html, /id="install-app"/);
});

test("cycle tracking is a dedicated tab and food scan remains in the food picker", () => {
  assert.match(html, /id="cycle-view"/);
  assert.match(html, /data-tab="cycle"/);
  const picker = html.match(/<dialog id="food-picker-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(picker, /id="scan-barcode"/);
  assert.match(html, /id="health-profile-fields"/);
});

test("food browsing is a categorized full-screen library with editable metadata and deletion", () => {
  const picker = html.match(/<dialog id="food-picker-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(picker, /class="picker-dialog food-browser-dialog"/);
  assert.match(picker, /id="food-browser-categories"/);
  assert.match(html, /name="category"/);
  assert.match(html, /name="subcategory"/);
  assert.match(html, /name="idealGroupId"/);
  assert.match(html, /id="food-browser-subcategories"/);
  assert.match(html, /name="icon"/);
  assert.match(app, /data-delete-food=/);
});

test("saving a food clears stale picker filters so the saved item is visible on return", () => {
  const submit = app.match(/\$\("#food-form"\)\.addEventListener\("submit", e => \{([\s\S]*?)\n\}\);/)?.[1] || "";
  assert.match(submit, /else db\.foods\.push\(food\)/);
  assert.match(submit, /persist\(\)/);
  assert.match(submit, /food-picker-search"\)\.value = ""/);
  assert.match(submit, /activeFoodCategory = "all"/);
  assert.match(submit, /activeFoodSubcategory = "all"/);
  assert.match(submit, /showDialog\(byId\("food-picker-dialog"\)\)/);
});

test("profile nutrition review distinguishes log coverage from lab results and links official guidance", () => {
  assert.match(html, /id="nutrition-lab-review"/);
  assert.match(html, /not a diagnosis or a recommendation to order tests/);
  assert.match(app, /function renderNutritionLabReview\(\)/);
  assert.match(app, /nutritionLabReview\(db\.profile, db\.diary/);
  assert.match(app, /target="_blank" rel="noopener noreferrer"/);
  assert.match(app, /NIH Office of Dietary Supplements/);
});

test("ideal foods can be searched, logged, created, and edited independently of USDA profiles", () => {
  const picker = html.match(/<dialog id="food-picker-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  const manager = html.match(/<dialog id="ideal-food-manager-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  const editor = html.match(/<dialog id="ideal-food-editor-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(picker, /id="manage-ideal-foods"/);
  assert.match(app, /matchingIdealGroups/);
  assert.match(app, /class="ideal-food-icon"/);
  assert.match(app, /idealFoodAsDiaryFood\(group\)/);
  assert.match(app, /data-select-ideal-group=/);
  assert.match(manager, /id="create-ideal-food"/);
  assert.match(app, /data-ideal-category-filter=/);
  assert.match(editor, /name="category"/);
  assert.match(editor, /name="subcategory"/);
  assert.match(app, /sourceDataset: current \? "User-edited ideal profile" : "User-defined ideal profile"/);
  assert.match(app, /updateFoodGroupOptions/);
});

test("food editor is full-screen and each saved food links to Open Food Facts", () => {
  const foodDialog = html.match(/<dialog id="food-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  const styles = fs.readFileSync("web/ux.css", "utf8");
  assert.match(foodDialog, /class="food-editor-dialog"/);
  assert.match(styles, /\.food-editor-dialog\[open\][\s\S]*?width:100vw/);
  assert.match(app, /function openFoodFactsUrl\(food\)/);
  assert.match(app, /function openFoodFactsLink\(food\)/);
  assert.match(app, /openFoodFactsLink\(food\)/);
  assert.match(app, /world\.openfoodfacts\.org\/product/);
  assert.match(app, /world\.openfoodfacts\.org\/cgi\/search\.pl/);
});

test("food diary supports manual grams and source-specific portion entry", () => {
  const amountForm = html.match(/<dialog id="food-amount-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  const foodForm = html.match(/<dialog id="food-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(amountForm, /name="amountMode"/);
  assert.match(amountForm, /name="grams" type="number"/);
  assert.match(amountForm, /name="portionSize"/);
  assert.match(amountForm, /name="portionCount" type="number"/);
  assert.match(amountForm, /id="food-portion-summary"[^>]*aria-live="polite"/);
  assert.match(foodForm, /name="servingSizeGrams"/);
  assert.match(foodForm, /Only enter a serving size reported on the product package or source/);
  assert.match(app, /serving_quantity,serving_quantity_unit/);
  assert.match(app, /openFoodFactsServingGrams\(product\)/);
  assert.match(app, /isIdealFood: true/);
  assert.match(app, /portionSizes: group\.portionSizes \|\| \[\]/);
  assert.match(app, /const servingGrams = Number\(food\.servingSizeGrams\)/);
  assert.match(amountForm, /name="grams" type="number"/);
  const diaryEntry = html.match(/<dialog id="diary-entry-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(diaryEntry, /inputmode="decimal"/);
  assert.match(diaryEntry, /Save quantity/);
  assert.match(app, /const grams = parseGrams\(event\.currentTarget\.elements\.grams\.value\)/);
});

test("food diary offers thumb-reachable entry and meal management controls", () => {
  assert.match(html, /id="quick-add-food"/);
  assert.match(app, /\$\("#quick-add-food"\)\.addEventListener\("click"/);
  assert.match(app, /data-meal-time=/);
  assert.match(app, /data-delete-meal=/);
  const styles = fs.readFileSync("web/ux.css", "utf8");
  assert.match(styles, /\.quick-add-food\{[\s\S]*?position:fixed/);
  assert.match(styles, /bottom:calc\(88px \+ env\(safe-area-inset-bottom\)\)/);
});

test("food library can filter by nutrient ranges and standard foods have typical portions", () => {
  assert.match(html, /id="food-library-search"/);
  assert.match(html, /id="food-library-nutrient"/);
  assert.match(html, /id="food-library-min"/);
  assert.match(html, /id="food-library-max"/);
  assert.match(app, /function renderFoodLibrary\(\)/);
  assert.match(app, /Number\(value\) >= minValue/);
  assert.match(app, /Cereali al cacao, riso soffiato Ideali/);
  assert.match(app, /servingSizeGrams: 45/);
  for (const name of ["Panino arabo", "Panini all'olio", "Spighette", "Pizza bianca", "Polenta cotta", "Filoncino sciabo", "Baguette francese", "Broccoli cotti"]) {
    assert.ok(app.includes(name), `Missing standard food: ${name}`);
  }
});

test("recipe diary keeps ingredient quantities expandable and adjustable by portions", () => {
  const amountDialog = html.match(/<dialog id="recipe-amount-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(amountDialog, /id="recipe-portion-controls"/);
  assert.match(amountDialog, /id="recipe-amount-ingredients"/);
  assert.match(app, /function changeRecipePortions\(change\)/);
  assert.match(app, /ingredientInputs\.length/);
  assert.match(app, /isRecipeLog: true/);
  assert.match(app, /recipe-diary-details/);
  assert.match(app, /data-recipe-diary-grams=/);
  assert.match(app, /data-delete-meal/);
});

test("barcode food creation closes the picker and clears stale filters on save", () => {
  assert.match(app, /const picker = byId\("food-picker-dialog"\);\s*const returnToPicker = picker\.open;\s*if \(returnToPicker\) picker\.close\(\);\s*openFoodEditor\(food, returnToPicker, true\)/);
  assert.match(app, /function prepareManualFoodFromBarcode\(barcode, message\) \{[\s\S]*?const returnToPicker = picker\.open;[\s\S]*?openFoodEditor\(null, returnToPicker\)/);
  assert.match(app, /function openFoodEditor\(food = null, returnToPicker = false, isNewFood = false\)/);
  assert.match(app, /editingFoodId = food && !isNewFood \? String\(food\.id\) : null/);
  const saveHandler = app.match(/\$\("#food-form"\)\.addEventListener\("submit", e => \{([\s\S]*?)\n\}\);/)?.[1] || "";
  assert.match(saveHandler, /if \(returnToPicker\) \{[\s\S]*?food-picker-search"\)\.value = ""[\s\S]*?activeFoodCategory = "all"[\s\S]*?activeFoodSubcategory = "all"/);
});

test("profile and walk forms expose the new estimates and optional inputs", () => {
  const walkForm = html.match(/<dialog id="walk-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(walkForm, /name="duration"[^>]*placeholder="Estimate from distance"/);
  assert.doesNotMatch(walkForm.match(/<input name="duration"[^>]*>/)?.[0] || "", /\brequired\b/);
  assert.match(walkForm, /name="slope"[^>]*value="\.5"/);
  assert.match(html, /id="profile-bmi-preview"/);
  assert.match(html, /id="goal-forecast"/);
  assert.match(app, /projectWeightGoal/);
});

test("Android WebView dialogs are forced to use the full viewport", () => {
  const styles = fs.readFileSync("web/ux.css", "utf8");
  assert.match(html, /window\.AndroidBridge[\s\S]*?wv\\\)/);
  assert.match(app, /window\.AndroidBridge[\s\S]*?wv\\\)/);
  assert.match(styles, /html\.android-webview dialog\[open\][\s\S]*?position:fixed!important/);
  assert.match(styles, /top:0!important;[\s\S]*?right:0!important;[\s\S]*?bottom:0!important;[\s\S]*?left:0!important/);
  assert.match(styles, /width:100vw!important/);
  assert.match(styles, /height:100vh!important/);
  assert.match(app, /function showDialog\(dialog\)[\s\S]*?sizeAndroidDialog\(dialog\)[\s\S]*?dialog\.showModal\(\)/);
  assert.match(app, /window\.innerWidth/);
  assert.match(app, /window\.innerHeight/);
});

test("bottom navigation icons use a consistent SVG size", () => {
  const nav = html.match(/<nav class="bottom-nav"[\s\S]*?<\/nav>/)?.[0] || "";
  for (const icon of ["home", "plate", "calendar", "person"]) {
    assert.match(nav, new RegExp(`data-app-icon="${icon}"`));
  }
  const styles = fs.readFileSync("web/ux.css", "utf8");
  assert.match(styles, /\.nav-item \[data-app-icon\] \.app-icon\{width:20px;height:20px\}/);
});

test("a meal can be assembled with shared times and multiple foods before saving", () => {
  const meal = html.match(/<dialog id="meal-builder-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(html, /id="start-meal"/);
  assert.match(meal, /name="mealStartTime" type="time"/);
  assert.match(meal, /name="mealEndTime" type="time"/);
  assert.match(meal, /id="meal-food-picker"/);
  assert.match(meal, /id="meal-draft"/);
  assert.match(app, /db\.diary\.push\(\.\.\.entries\)/);
  assert.match(app, /foodDiaryEntry\(source, grams, meal, start, end\)/);
  assert.match(app, /recipeDiaryEntry\(source, grams, meal, start, end\)/);
});

test("profile allergies collapse, BMI opens detailed guidance, and shopping items can be cleared or removed", () => {
  assert.match(app, /class="optional-details allergy-details"/);
  assert.match(html, /id="bmi-info-dialog"/);
  assert.match(html, /id="clear-completed-shopping"/);
  assert.match(app, /data-remove-shopping=/);
  const styles = fs.readFileSync("web/ux.css", "utf8");
  assert.match(styles, /#diary-list\{margin-bottom:20px\}/);
});

test("web interface uses custom vector icons instead of emoji", () => {
  assert.doesNotMatch(`${html}\n${app}`, /\p{Extended_Pictographic}/u);
  assert.match(app, /const iconMarkup =/);
  assert.match(app, /<svg class="app-icon/);
});

test("profile captures date of birth instead of asking for age", () => {
  assert.match(html, /name="dateOfBirth" type="date"/);
  assert.doesNotMatch(html, /name="age"/);
  assert.match(app, /ageFromDateOfBirth\(dateOfBirth, today\)/);
});

test("barcode entry has an offline manual fallback and stores the scanned identifier", () => {
  assert.match(html, /name="barcode" type="hidden"/);
  assert.match(html, /id="barcode-manual-form"[\s\S]*?name="rawBarcode"/);
  assert.match(app, /extractProductGtin\(barcode\)/);
  assert.match(app, /prepareManualFoodFromBarcode\(productCode/);
  assert.match(app, /Open Food Facts/);
});

test("foods expose a brand field and diary walks can be edited or deleted", () => {
  const foodForm = html.match(/<dialog id="food-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  const walkForm = html.match(/<dialog id="walk-dialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.match(foodForm, /name="brand"/);
  assert.match(walkForm, /name="date" type="date"/);
  assert.match(walkForm, /id="delete-walk"/);
  assert.match(app, /data-edit-walk=/);
  assert.match(app, /data-delete-walk=/);
  assert.match(app, /activeWalkId/);
});

test("nutrient icons open source-linked plain-language information", () => {
  assert.match(html, /id="nutrient-info-dialog"/);
  assert.match(app, /data-nutrient-info=/);
  assert.match(app, /nutrient\.info/);
  assert.match(app, /nutrient\.source/);
  assert.match(app, /new URL\(nutrient\.source\)\.hostname/);
});

test("period language and prediction are shown with a limitation notice", () => {
  assert.match(html, />Period<\/button>/);
  assert.match(app, /calendar: \{ color: "#c6a9ec"/);
  assert.match(app, /Estimated next period window/);
  assert.match(app, /not a diagnosis or contraception advice/);
});

test("desktop layouts use a responsive grid while keeping the mobile layout vertically stacked", () => {
  const styles = fs.readFileSync("web/ux.css", "utf8");
  assert.match(styles, /@media\(min-width:1000px\)/);
  assert.match(styles, /\.view\.active\{display:grid/);
  assert.match(styles, /@media\(max-width:600px\)/);
});

test("standalone app is self-contained and up to date with web sources", () => {
  const standalonePath = path.join(__dirname, "../web/claife-standalone.html");
  const standalone = fs.readFileSync(standalonePath, "utf8");
  assert.equal(standalone, buildStandaloneHtml());
  assert.doesNotMatch(standalone, /<script[^>]+src=|<link[^>]+(?:stylesheet|manifest|icon)/i);
  assert.match(standalone, /id="android-html-tools"/);
  assert.match(standalone, /id="import-custom-html"/);
});
