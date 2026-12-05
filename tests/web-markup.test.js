const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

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
  assert.match(serviceWorker, /"\.\/app\.js"/);
});
