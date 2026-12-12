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

assert.match(html, /id="details-modal"/, "Read-only source metadata details modal must exist");
assert.match(html, /data-detail=/, "Library rows must expose a details action");
assert.match(html, /function openDetails\(id\)/, "Details buttons must call a defined handler");
assert.match(html, /seasonNavigation/, "Details view must render season navigation metadata");
assert.match(html, /episodeSchedule/, "Details view must render episode schedule metadata");
assert.match(html, /selectedEpisode/, "Details view must render selected episode metadata");
assert.match(html, /Доступність у каталозі/, "Details view must distinguish catalogue availability from personal watch state");
assert.match(html, /typeof ep\.available==="boolean"\?/, "Episode schedule must omit availability when the source did not expose a boolean value");
assert.doesNotMatch(html, /Доступність: .*ep\.available\?"Є":"Не позначено"/, "Missing episode availability must not be rendered as unavailable");

assert.match(html, /if\(Array\.isArray\(x\.seasonNavigation\)&&x\.seasonNavigation\.length\)/, "Missing season navigation must be safely omitted");
assert.match(html, /if\(Array\.isArray\(x\.episodeSchedule\)&&x\.episodeSchedule\.length\)/, "Missing episode schedule must be safely omitted");
assert.match(html, /if\(Array\.isArray\(x\.translators\)&&x\.translators\.length\)/, "Missing translators must be safely omitted");
assert.match(html, /if\(Array\.isArray\(x\.franchiseParts\)&&x\.franchiseParts\.length\)/, "Missing franchise parts must be safely omitted");
assert.match(html, /const line=\(label,value\)=>value==null\|\|value===""\?"":/, "Missing scalar metadata must not render empty placeholder fields");
assert.match(html, /esc\(e\.title\)/, "Episode titles must be HTML-escaped");
assert.match(html, /safeWebUrl\(p\.url\)/, "Franchise links must pass the HTTP(S)-only URL validator");
assert.match(html, /rel="noopener"/, "External franchise links must use noopener");
assert.match(html, /if\(!out\.replace\(\/<\[\^>\]\*>\/g,""\)\.trim\(\)\)/, "Empty metadata must show a safe empty-state message");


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
