const fs = require("fs");
const path = require("path");
const assert = require("assert");

const html = fs.readFileSync(path.join(__dirname, "..", "Index.html"), "utf8");
const script = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1];
assert.ok(script, "Index.html must contain the browser script");
new Function(script);

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const references = [...script.matchAll(/\$\(\s*"([^"]+)"\s*\)/g)].map(match => match[1]);
const missing = [...new Set(references.filter(id => !ids.has(id)))];
assert.deepStrictEqual(missing, [], "Every JavaScript DOM reference must exist in the HTML");

assert.match(html, /function openEdit\(id\)/, "Edit buttons must call a defined handler");
assert.match(html, /Очікую нові серії/, "The approved unified waiting label must be present");
assert.match(html, /Не зацікавило/, "The not-interested status must be available");
assert.match(html, /value="Жду перевод"/, "Legacy translation status value must remain unchanged");
assert.match(html, /value="Жду следующий сезон"/, "Legacy next-season status value must remain unchanged");
assert.match(html, /hdrezka-main-nightscape-4x\.webp/, "Approved main Nightscape artwork must be referenced");
assert.match(html, /hdrezka-sidebar-nightscape-4x\.webp/, "Approved sidebar Nightscape artwork must be referenced");
assert.doesNotMatch(html, /hdrezka-desktop-(?:header\.jpg|sidebar\.webp)/, "Superseded artwork paths must not remain in the Google UI");
assert.doesNotMatch(html, /Авторизовано/, "Google Edition must not claim direct HDRezka authorization");
assert.doesNotMatch(script, /add-open-2/, "Removed duplicate add button must not be referenced");

console.log("Google Edition UI contract checks passed.");
