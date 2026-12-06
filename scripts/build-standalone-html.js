const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function replaceRequired(html, pattern, replacement, description) {
  if (!pattern.test(html)) {
    throw new Error(`Could not find ${description} in web/index.html.`);
  }
  return html.replace(pattern, replacement);
}

function buildStandaloneHtml() {
  let html = read("web/index.html");
  html = replaceRequired(html, /  <link rel="manifest"[^>]*>\n/, "", "web manifest link");
  html = replaceRequired(html, /  <link rel="icon"[^>]*>\n/, "", "favicon link");
  html = replaceRequired(html, /  <link rel="apple-touch-icon"[^>]*>\n/, "", "touch icon link");
  html = replaceRequired(
    html,
    /  <link rel="stylesheet" href="\.\/styles\.css">\n/,
    `  <style>\n${read("web/styles.css")}\n  </style>\n`,
    "main stylesheet link"
  );
  html = replaceRequired(
    html,
    /  <link rel="stylesheet" href="\.\/ux\.css">\n/,
    `  <style>\n${read("web/ux.css")}\n  </style>\n`,
    "UX stylesheet link"
  );
  html = replaceRequired(
    html,
    /  <script src="\.\/domain\.js"><\/script>\n/,
    `  <script>\n${read("web/domain.js")}\n  </script>\n`,
    "domain script link"
  );
  html = replaceRequired(
    html,
    /  <script src="\.\/food-groups\.js"><\/script>\n/,
    `  <script>\n${read("web/food-groups.js")}\n  </script>\n`,
    "ideal food groups script link"
  );
  html = replaceRequired(
    html,
    /  <script src="\.\/app\.js"><\/script>\n/,
    `  <script>\n${read("web/app.js")}\n  </script>\n`,
    "app script link"
  );
  return html;
}

if (require.main === module) {
  const output = path.join(root, "web/claife-standalone.html");
  fs.writeFileSync(output, buildStandaloneHtml());
  process.stdout.write(`Generated ${path.relative(root, output)}\n`);
}

module.exports = { buildStandaloneHtml };
