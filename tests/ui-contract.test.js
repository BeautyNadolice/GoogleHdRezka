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
assert.match(html, /class="library-grid-wrap"/, "Library must use the responsive card-grid container");
assert.match(html, /\.library-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, "Wide screens must show two library columns");
assert.match(html, /@media\(max-width:850px\)\{\.library-grid\{grid-template-columns:1fr\}\}/, "Narrow screens must collapse the library to one column");
assert.match(html, /<article class="library-card">/, "Each library entry must render as a card");
assert.match(html, /class="card-open" type="button" data-detail=/, "Poster/title area must open Details");
assert.match(html, /data-edit=/, "Card edit action must remain separate from Details");
assert.doesNotMatch(html, /<table class="library-table">/, "The old horizontally scrolling library table must be removed");


assert.match(html, /id="details-modal"/, "Read-only source metadata details modal must exist");
assert.match(html, /data-detail=/, "Library rows must expose a details action");
assert.match(html, /function openDetails\(id\)/, "Details buttons must call a defined handler");
assert.match(html, /candidate\.country/, "Candidate preview must show country");
assert.match(html, /candidate\.translators/, "Candidate preview must show translators and Premium flags");
assert.match(html, /safeWebUrl\(candidate\.poster\)/, "Candidate poster must be rendered only with a safe HTTP(S) URL");
assert.match(html, /franchise-preview-poster/, "Candidate preview must render the poster image");
assert.match(html, /candidate\.translationPopularity/, "Candidate preview must show translation popularity when available");
assert.match(html, /candidate\.seasonNavigation/, "Candidate preview must show season navigation when available");
assert.match(html, /candidate\.selectedEpisode/, "Candidate preview must show selected episode when available");
assert.match(html, /candidate\.episodeSchedule/, "Candidate preview must show episode schedule summary when available");
assert.match(html, /seasonNavigation/, "Details view must render season navigation metadata");
assert.match(html, /episodeSchedule/, "Details view must render episode schedule metadata");
assert.match(html, /selectedEpisode/, "Details view must render selected episode metadata");
assert.match(html, /Доступність у каталозі/, "Details view must distinguish catalogue availability from personal watch state");
assert.match(html, /typeof ep\.available==="boolean"\?/, "Episode schedule must omit availability when the source did not expose a boolean value");
assert.doesNotMatch(html, /Доступність: .*ep\.available\?"Є":"Не позначено"/, "Missing episode availability must not be rendered as unavailable");

assert.match(html, /if\(Array\.isArray\(x\.seasonNavigation\)&&x\.seasonNavigation\.length\)/, "Missing season navigation must be safely omitted");
assert.match(html, /if\(Array\.isArray\(x\.episodeSchedule\)&&x\.episodeSchedule\.length\)/, "Missing episode schedule must be safely omitted");
assert.match(html, /if\(Array\.isArray\(x\.translators\)&&x\.translators\.length\)/, "Missing translators must be safely omitted");
assert.match(html, /const franchiseParts=Array\.isArray\(x\.franchiseParts\)\?x\.franchiseParts:\[\]/, "Missing franchise parts must be safely omitted");
assert.match(html, /const line=\(label,value\)=>value==null\|\|value===""\|\|\(Array\.isArray\(value\)&&!value\.length\)\?"":/, "Missing scalar or empty-array metadata must not render empty placeholder fields");
assert.match(html, /esc\(e\.title\)/, "Episode titles must be HTML-escaped");
assert.match(html, /safeWebUrl\(p\.url\)/, "Franchise links must pass the HTTP(S)-only URL validator");
assert.match(html, /rel="noopener"/, "External franchise links must use noopener");
assert.match(html, /if\(!out\.replace\(\/<\[\^>\]\*>\/g,""\)\.trim\(\)\)/, "Empty metadata must show a safe empty-state message");
assert.match(html, /details-hero/, "Details must use a poster-and-core-facts header");
assert.match(html, /details-poster/, "Details must show the source poster when available");
assert.match(html, /details-imdb/, "Details must show the IMDb-only score distinctly");
assert.match(html, /translationPopularity/, "Translation popularity must be a separate section from translation quality");
assert.match(html, /premium-mark/, "Premium translators must be visibly distinguished");
assert.match(html, /franchise-current/, "The current franchise part must be highlighted");
assert.match(html, /data-franchise-select=/, "Franchise parts must offer a safe preview selection");
assert.match(html, /franchise-preview/, "Details must provide a franchise preview panel");
assert.match(html, /запису до бібліотеки не буде/, "Franchise candidate preview must remain read-only");
assert.match(html, /data-franchise-html/, "Franchise candidate preview must accept a saved HTML page");
assert.match(html, /previewFranchiseCandidateHtml/, "Franchise candidate preview must call the read-only HTML validator");
assert.match(html, /Вже є у бібліотеці/, "A franchise part already present in the library must be identified");
assert.match(html, /function findFranchiseLocalMatch\(/, "Franchise duplicate detection must use an isolated identity matcher");
assert.match(html, /localMatch\.state==="ambiguous"/, "Ambiguous franchise matches must be blocked rather than auto-selected");
assert.match(html, /if\(id&&/, "A supplied stable ID must take precedence over URL fallback");



assert.match(html, /Очікую нові серії/, "The approved unified waiting label must be present");
assert.match(html, /Не зацікавило/, "The not-interested status must be available");
assert.match(html, /value="Жду перевод"/, "Legacy translation status value must remain unchanged");
assert.match(html, /value="Жду следующий сезон"/, "Legacy next-season status value must remain unchanged");
assert.match(html, /hdrezka-main-nightscape-4x\.webp/, "Approved main Nightscape artwork must be referenced");
assert.match(html, /hdrezka-sidebar-nightscape-4x\.webp/, "Approved sidebar Nightscape artwork must be referenced");
assert.doesNotMatch(html, /hdrezka-desktop-(?:header\.jpg|sidebar\.webp)/, "Superseded artwork paths must not remain in the Google UI");
assert.doesNotMatch(html, /Авторизовано/, "Google Edition must not claim direct HDRezka authorization");
assert.doesNotMatch(script, /add-open-2/, "Removed duplicate add button must not be referenced");


/*
 * Behavioral Details-modal checks. Execute the actual openDetails function
 * against sanitized parser fixtures and a tiny in-memory DOM, without loading
 * Google Apps Script, Drive, or a live library.
 */
const vm = require("vm");
const backend = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8") + "\n;globalThis.__detailsTest={parseHdrezkaMetadataHtml_};";
const backendContext = { Map, Set, Date, JSON, Object, String, Number, Array, Math, URL };
vm.createContext(backendContext);
vm.runInContext(backend, backendContext);

const matcherStart = script.indexOf("function findFranchiseLocalMatch(");
const matcherEnd = script.indexOf("function openDetails(id){", matcherStart);
assert.ok(matcherStart >= 0 && matcherEnd > matcherStart, "Franchise identity matcher must be extractable");
const matcherSource = script.slice(matcherStart, matcherEnd).trim();
const safeUrlForMatch = value => {
  if (typeof value !== "string" || !value.trim()) return "";
  try { const u = new URL(value.trim()); return /^https?:$/.test(u.protocol) ? u.href : ""; }
  catch (_) { return ""; }
};
const findFranchiseLocalMatch = new Function("safeWebUrl", "return (" + matcherSource + ");")(safeUrlForMatch);
const matchLibrary = [
  { id: "current", rezkaId: "10", url: "https://rezka.ag/film/current.html" },
  { id: "same-url-other-id", rezkaId: "999", url: "https://rezka.ag/film/part.html" },
  { id: "same-id", rezkaId: "56426", url: "https://mirror.example/other.html" }
];
assert.strictEqual(findFranchiseLocalMatch("56426", "https://rezka.ag/film/part.html", "current", matchLibrary).state, "existing");
assert.strictEqual(findFranchiseLocalMatch("56426", "https://rezka.ag/film/part.html", "current", matchLibrary).matchBy, "rezkaId");
assert.strictEqual(findFranchiseLocalMatch("56426", "https://rezka.ag/film/part.html", "current", matchLibrary).matches[0].id, "same-id");
assert.strictEqual(findFranchiseLocalMatch("77777", "https://rezka.ag/film/part.html", "current", matchLibrary).state, "not_found", "An unmatched supplied ID must not fall back to a URL collision");
assert.strictEqual(findFranchiseLocalMatch("", "https://rezka.ag/film/part.html?player=1#watch", "current", matchLibrary).state, "existing", "URL fallback is allowed only when no stable ID is supplied");
assert.strictEqual(findFranchiseLocalMatch("", "javascript:alert(1)", "current", matchLibrary).state, "unverifiable");
const ambiguousLibrary = matchLibrary.concat([{ id: "same-id-2", rezkaId: "56426", url: "https://other.example/duplicate.html" }]);
assert.strictEqual(findFranchiseLocalMatch("56426", "https://rezka.ag/film/part.html", "current", ambiguousLibrary).state, "ambiguous");
assert.strictEqual(findFranchiseLocalMatch("10", "https://rezka.ag/film/current.html", "current", matchLibrary).state, "not_found", "The currently opened record must not count as a duplicate");

const parseMetadata = backendContext.__detailsTest.parseHdrezkaMetadataHtml_;
const fixtureDir = path.join(__dirname, "fixtures");
const horton = parseMetadata(fs.readFileSync(path.join(fixtureDir, "horton-cartoon.html"), "utf8"));
const kisMeow = parseMetadata(fs.readFileSync(path.join(fixtureDir, "kis-meow-cartoon.html"), "utf8"));
const doctor = parseMetadata(fs.readFileSync(path.join(fixtureDir, "doctor-stone-relations.html"), "utf8"));
const film = parseMetadata(fs.readFileSync(path.join(fixtureDir, "amziah-king-film.html"), "utf8"));
const legacy = { id: "legacy", title: "Старий запис", status: "Смотрю", season: "", episode: "", note: "keep" };

const openDetailsStart = script.indexOf("function openDetails(id){");
const openDetailsEnd = script.indexOf("function closeEntry()", openDetailsStart);
assert.ok(openDetailsStart >= 0 && openDetailsEnd > openDetailsStart, "Details handler must be extractable for isolated rendering tests");
const openDetailsSource = script.slice(openDetailsStart, openDetailsEnd).trim();
const renderDetails = new Function("entries", "$", "esc", "kindLabel", "safeWebUrl", "findFranchiseLocalMatch", "return (" + openDetailsSource + ");");

let lastRenderedDetailsTitle = "";
let lastRenderedFranchisePreview = "";
function renderRecord(record, libraryEntries, clickFranchiseIndex) {
  const nodes = {
    "details-title": { textContent: "" },
    "details-content": {
      innerHTML: "",
      buttons: [],
      querySelectorAll(selector) {
        if (selector !== "[data-franchise-select]") return [];
        const matches=[...this.innerHTML.matchAll(/data-franchise-select="(\d+)"/g)];
        this.buttons=matches.map(match=>{
          const button={dataset:{franchiseSelect:match[1]},listeners:{},classList:{toggle(name,value){this[name]=value;}},addEventListener(name,fn){this.listeners[name]=fn;}};
          return button;
        });
        return this.buttons;
      }
    },
    "franchise-preview": { innerHTML: "", querySelector() { return null; }, classList: { hidden: true, remove() { this.hidden = false; } } },
    "details-modal": { classList: { removed: false, remove() { this.removed = true; } } }
  };
  const before = JSON.stringify(record);
  const handler = renderDetails(libraryEntries || [record], id => nodes[id], value =>
    String(value == null ? "" : value).replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    value => value || "Інше",
    value => { if (typeof value !== "string" || !value.trim()) return ""; try { const u = new URL(value.trim(), "https://rezka.ag/"); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch (_) { return ""; } },
    findFranchiseLocalMatch
  );
  handler(record.id || "test");
  if(clickFranchiseIndex!=null&&nodes["details-content"].buttons[clickFranchiseIndex])nodes["details-content"].buttons[clickFranchiseIndex].listeners.click();
  lastRenderedFranchisePreview=nodes["franchise-preview"].innerHTML;
  assert.strictEqual(nodes["details-modal"].classList.removed, true, "Details modal should open");
  assert.strictEqual(nodes["details-title"].textContent, record.title || "Деталі тайтлу");
  lastRenderedDetailsTitle = nodes["details-title"].textContent;
  assert.strictEqual(JSON.stringify(record), before, "Opening Details must not mutate library data");
  return nodes["details-content"].innerHTML;
}

const hortonDetails = renderRecord(Object.assign({ id: "horton" }, horton));
assert.match(hortonDetails, /Сезони та навігація/);
assert.match(hortonDetails, /Розклад серій/);
assert.match(hortonDetails, /Вибрана на сторінці серія/);
assert.match(hortonDetails, /Доступність у каталозі: Є/);
assert.match(hortonDetails, /Fish Out of Water\/Hiccup Trip/);

const kisDetails = renderRecord(Object.assign({ id: "kis" }, kisMeow));
assert.match(kisDetails, /31 серій/);
assert.match(kisDetails, /Lovestruck/);
assert.doesNotMatch(kisDetails, /IMDb/);

const doctorDetails = renderRecord(Object.assign({ id: "doctor" }, doctor));
assert.match(doctorDetails, /Переклади та озвучення/);
assert.match(doctorDetails, /AniLibria/);
assert.match(doctorDetails, /Частини франшизи/);
assert.match(doctorDetails, /Доктор Стоун: Научное будущее/);
assert.doesNotMatch(doctorDetails, /9\.1|9\.8/, "Franchise rating cells must not be surfaced");

const filmDetails = renderRecord(Object.assign({ id: "film" }, film));
assert.match(filmDetails, /Переклади та озвучення/);
assert.match(filmDetails, /Украинский двухголосый|Український/);
assert.doesNotMatch(filmDetails, /Розклад серій|Сезони та навігація/);

const legacyDetails = renderRecord(legacy);
assert.match(legacyDetails, /Додаткових метаданих для цього запису поки немає/);
assert.doesNotMatch(legacyDetails, /undefined|null/);
assert.doesNotMatch(legacyDetails, /href="https:\/\/rezka\.ag\//, "Missing franchise URL must not become a link to the site root");

const partialDetailsCases = [
  { id: "legacy-poster-only", poster: "https://rezka.ag/poster.jpg" },
  { id: "legacy-description-only", description: "Only legacy synopsis." },
  { id: "legacy-rating-only", imdbRating: 7.2 },
  { id: "legacy-translator-only", translators: [{ name: "Legacy dub" }] },
  { id: "legacy-season-only", seasonNavigation: [{ seasonNumber: 1, episodeCount: 12 }] }
];
partialDetailsCases.forEach((record) => {
  const rendered = renderRecord(record);
  assert.doesNotMatch(rendered, /undefined|null/);
  assert.doesNotMatch(rendered, /Kinopoisk|Кинопоиск/);
});
assert.match(renderRecord(partialDetailsCases[1]), /Only legacy synopsis/);
assert.match(renderRecord(partialDetailsCases[2]), /7\.2/);
assert.match(renderRecord(partialDetailsCases[3]), /Legacy dub/);
assert.match(renderRecord(partialDetailsCases[4]), /Сезон 1/);



const richRecord = { id: "rich", title: "Тест", url: "https://rezka.ag/film/test.html", poster: "https://rezka.ag/poster.jpg", original: "Original title", releaseState: "Очікується прем'єра", imdbRating: 8.4, translationPopularity: [{ name: "AniLibria", percentage: 72, rank: 1 }], translators: [{ name: "AniLibria", language: "Українська", premium: true, active: true }], franchiseParts: [{ title: "Поточний тайтл", year: 2026, url: "https://rezka.ag/film/test.html", current: true }, { title: "Інша частина", year: 2025, url: "https://rezka.ag/animation/adventures/56426-other.html", current: false }] };
const progressSemanticsDetails = renderRecord({
  id: "progress-semantics", title: "Progress semantics", source: "HDRezka",
  season: "1 сезон", episode: "5 серия",
  userProgress: { season: 1, episode: 3, updatedAt: "2026-12-01T10:00:00.000Z" }
});
assert.match(progressSemanticsDetails, /Дані зі списку HDRezka/, "Imported season/episode values must be labelled as source catalogue data");
assert.match(progressSemanticsDetails, /Мій прогрес/, "Explicit userProgress must have its own personal-progress section");
assert.match(progressSemanticsDetails, /3 серія/, "Personal progress must display the user's episode, not the source's latest episode");
assert.match(progressSemanticsDetails, /5 серия/, "The HDRezka list position must retain its source label");
assert.doesNotMatch(progressSemanticsDetails, /5 серия серій/, "Do not append a second episode suffix to source text");

const selectorSummaryStart = script.indexOf("function episodeSelectorProgressSummary(record){");
const selectorSummaryEnd = script.indexOf("function episodeCountLabel(", selectorSummaryStart);
assert.ok(selectorSummaryStart >= 0 && selectorSummaryEnd > selectorSummaryStart, "Episode selector summary helper must be extractable");
const selectorSummary = new Function(script.slice(selectorSummaryStart, selectorSummaryEnd) + "\nreturn episodeSelectorProgressSummary;")();
const selectorRecord = {
  source: "HDRezka",
  userProgress: { season: 1, episode: 5 },
  seasonNavigation: [{ seasonNumber: 1, episodes: Array.from({ length: 8 }, (_, i) => ({ episodeNumber: i + 1 })) }]
};
assert.deepStrictEqual(JSON.parse(JSON.stringify(selectorSummary(selectorRecord))), {
  seasonNumber: 1, latestListedEpisode: 8, remainingCount: 3
}, "The same-season selector should report three listed episodes after personal progress");
assert.strictEqual(selectorSummary(Object.assign({}, selectorRecord, { userProgress: { season: 2, episode: 5 } })), null, "Do not compare progress across different seasons");
assert.strictEqual(selectorSummary(Object.assign({}, selectorRecord, { seasonNavigation: [{ seasonNumber: 1, episodes: [{ episodeNumber: 1 }, { episodeNumber: 2 }, { episodeNumber: 4 }] }] })), null, "A gapped selector must not produce a remaining count");
assert.strictEqual(selectorSummary(Object.assign({}, selectorRecord, { episodeSchedule: [{ seasonNumber: 1, episodeNumber: 9, available: true }] })), null, "A confirmed available schedule episode beyond the selector makes the snapshot inconsistent");
assert.strictEqual(selectorSummary(Object.assign({}, selectorRecord, { userProgress: { season: 1, episode: 8 } })).remainingCount, 0);
const selectorPluralStart = script.indexOf("function episodeCountLabel(");
const selectorPluralEnd = script.indexOf("function statusClass(", selectorPluralStart);
const selectorPlural = new Function(script.slice(selectorPluralStart, selectorPluralEnd) + "\nreturn episodeCountLabel;")();
assert.strictEqual(selectorPlural(1), "серія");
assert.strictEqual(selectorPlural(3), "серії");
assert.strictEqual(selectorPlural(5), "серій");
assert.strictEqual(selectorPlural(11), "серій");
const cardStart = script.indexOf("function cardHtml(x){");
const cardEnd = script.indexOf("function openModal(", cardStart);
assert.ok(cardStart >= 0 && cardEnd > cardStart, "Library card renderer must be extractable");
const cardRenderer = new Function("safeWebUrl", "esc", "kindLabel", "hasSystemUpdate", "statusClass", "statusLabel", "episodeSelectorProgressSummary", "episodeCountLabel", "return (" + script.slice(cardStart, cardEnd).trim() + ");")(
  () => "", value => String(value == null ? "" : value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
  value => value || "Інше", () => false, () => "", value => value || "Без статусу", selectorSummary, selectorPlural
);
const selectorCard = cardRenderer(Object.assign({ id: "selector-card", title: "Selector test", kind: "Аниме", status: "Смотрю" }, selectorRecord));
assert.match(selectorCard, /Мій прогрес: 1 сезон · 5 серія/);
assert.match(selectorCard, /У списку HDRezka ще 3 серії/);

const richDetails = renderRecord(richRecord, [richRecord, { id: "other", rezkaId: "56426", url: "https://rezka.ag/animation/adventures/56426-other.html" }], 1);
assert.match(richDetails, /Original title/);
assert.match(richDetails, /Очікується прем&#39;єра/);
assert.match(richDetails, /IMDb/);
assert.match(richDetails, /8\.4/);
assert.match(richDetails, /72%/);
assert.match(richDetails, /PREMIUM/);
assert.match(richDetails, /franchise-current/);
assert.match(richDetails, /Переглянути частину/);
assert.match(richDetails, /Вже є у бібліотеці/);
assert.match(lastRenderedFranchisePreview, /Попередній перегляд частини/);
assert.match(lastRenderedFranchisePreview, /Ця частина вже є у бібліотеці/);
assert.match(lastRenderedFranchisePreview, /збіг за HDRezka ID/);
assert.match(lastRenderedFranchisePreview, /Тип: не надано у списку франшизи/);
assert.match(lastRenderedFranchisePreview, /HDRezka ID: 56426/);
assert.match(lastRenderedFranchisePreview, /Завантаж збережену HTML-сторінку/);
assert.match(lastRenderedFranchisePreview, /data-franchise-html/);
assert.match(lastRenderedFranchisePreview, /запису до бібліотеки не буде/);
assert.doesNotMatch(richDetails, /Kinopoisk|Кинопоиск/);
assert.doesNotMatch(lastRenderedFranchisePreview, /saveEntries|commitHtmlImport/);

const hostileDetails = renderRecord({
  id: "hostile", title: '<img src=x onerror="alert(1)">',
  description: '<script>alert(1)</script>',
  franchiseUrl: "javascript:alert(1)",
  franchiseParts: [{ title: '<svg onload="alert(1)">', url: "javascript:alert(1)" }]
});
assert.strictEqual(lastRenderedDetailsTitle, '<img src=x onerror="alert(1)">', "Untrusted title must be assigned as textContent, not parsed as HTML");
assert.match(hostileDetails, /&lt;script&gt;/);
assert.match(hostileDetails, /&lt;svg/);
assert.doesNotMatch(hostileDetails, /<img|<script|<svg|javascript:/);

console.log("Google Edition Details behavioral rendering checks passed.");


/*
 * Editor regression: removing the sourceSite control must not erase legacy
 * values. Existing records keep sourceSite and unknown fields.
 */
assert.match(html, /id="f-user-season" type="number"/, "The editor must expose a numeric personal season field");
assert.match(html, /id="f-user-episode" type="number"/, "The editor must expose a numeric personal episode field");
assert.match(script, /const progressPrefix=personalPosition\?"Мій прогрес: "/, "Cards must prefer explicit personal progress when available");
assert.doesNotMatch(html, /id="f-sourceSite"/, "The source/site editor field must be removed");
assert.doesNotMatch(script, /\$\("f-sourceSite"\)/, "Editor save must not read the removed source/site control");
const openModalLine = script.split("\n").find(line => line.trim().startsWith("function openModal(")) || "";
assert.doesNotMatch(openModalLine, /sourceSite/, "Editor open handler must not access the removed source/site control");
const saveEntryStart = script.indexOf("async function saveEntry(){");
const saveEntryEnd = script.indexOf("async function removeEntry", saveEntryStart);
assert.ok(saveEntryStart >= 0 && saveEntryEnd > saveEntryStart, "Editor save handler must be extractable");
const saveEntrySource = script.slice(saveEntryStart, saveEntryEnd).trim();
const editorSave = new Function("$", "entries", "editingId", "save", "closeEntry", "alert", "return (" + saveEntrySource + ");");
const editorValues = {
  "f-title": { value: "Updated title" }, "f-original": { value: "Original" },
  "f-kind": { value: "Аниме" }, "f-status": { value: "Смотрю" },
  "f-season": { value: "2 сезон" }, "f-episode": { value: "4 серия" },
  "f-total": { value: "12" }, "f-dubbing": { value: "Ukrainian dub" },
  "f-url": { value: "https://rezka.ag/animation/test.html" },
  "f-poster": { value: "https://rezka.ag/poster.jpg" }, "f-note": { value: "Keep note" },
  "f-user-season": { value: "3" }, "f-user-episode": { value: "7" }
};
const editorGet = id => editorValues[id];
const legacyEditorRecord = {
  id: "legacy-edit", source: "Вручну", sourceSite: "Legacy external source",
  title: "Old title", status: "Смотрю", note: "Old note",
  privateCustomField: { keep: true }, imdbRating: 8.1,
  userProgress: { season: 1, episode: 2, updatedAt: "2026-12-01T10:00:00.000Z" }
};
let savedEditorEntries = null, editorClosed = false, editorError = null;
const saveEditor = async next => { savedEditorEntries = next; return { ok: true }; };
editorSave(editorGet, [legacyEditorRecord], "legacy-edit", saveEditor, () => { editorClosed = true; }, e => { editorError = e; })().then(() => {
  assert.ifError(editorError);
  assert.strictEqual(savedEditorEntries[0].sourceSite, "Legacy external source", "Editing must preserve a legacy sourceSite value");
  assert.deepStrictEqual(savedEditorEntries[0].privateCustomField, { keep: true }, "Editing must preserve unknown fields");
  assert.strictEqual(savedEditorEntries[0].imdbRating, 8.1, "Editing must preserve source metadata");
  assert.strictEqual(savedEditorEntries[0].title, "Updated title");
  assert.deepStrictEqual(savedEditorEntries[0].userProgress && { season: savedEditorEntries[0].userProgress.season, episode: savedEditorEntries[0].userProgress.episode }, { season: 3, episode: 7 }, "Saving the editor must persist explicit personal progress");
  assert.ok(/^\d{4}-\d\d-\d\dT/.test(savedEditorEntries[0].userProgress.updatedAt), "Personal progress must carry an ISO timestamp");
  assert.strictEqual(editorClosed, true);
}).catch(error => { throw error; });

let addedProgressEntries = null;
editorSave(editorGet, [], null, async next => { addedProgressEntries = next; return { ok: true }; }, () => {}, e => { throw e; })().then(() => {
  assert.strictEqual(addedProgressEntries.length, 1);
  assert.strictEqual(addedProgressEntries[0].source, "Вручную");
  assert.deepStrictEqual({ season: addedProgressEntries[0].userProgress.season, episode: addedProgressEntries[0].userProgress.episode }, { season: 3, episode: 7 }, "A new manual entry must retain the explicitly entered personal progress");
}).catch(error => { throw error; });

let clearedProgressEntries = null;
const clearedProgressValues = Object.assign({}, editorValues, {
  "f-user-season": { value: "" }, "f-user-episode": { value: "" }
});
editorSave(id => clearedProgressValues[id], [legacyEditorRecord], "legacy-edit", async next => { clearedProgressEntries = next; return { ok: true }; }, () => {}, e => { throw e; })().then(() => {
  assert.strictEqual(Object.prototype.hasOwnProperty.call(clearedProgressEntries[0], "userProgress"), false, "Clearing both progress inputs must clear personal progress explicitly");
}).catch(error => { throw error; });

let partialProgressSaved = false, partialProgressAlert = "";
const partialProgressValues = Object.assign({}, editorValues, {
  "f-user-season": { value: "3" }, "f-user-episode": { value: "" }
});
const partialProgressGet = id => partialProgressValues[id];
const partialProgressSave = async () => { partialProgressSaved = true; return { ok: true }; };
editorSave(partialProgressGet, [legacyEditorRecord], "legacy-edit", partialProgressSave, () => {}, message => { partialProgressAlert = message; })().then(() => {
  assert.strictEqual(partialProgressSaved, false, "A partial personal progress position must not be saved");
  assert.match(partialProgressAlert, /вкажи і сезон, і переглянуту серію/);
}).catch(error => { throw error; });

/*
 * Status compatibility contract: new personal statuses are additive.
 * Legacy stored values remain unchanged and retain their existing labels/classes.
 */
const updateHelperSource = script.split("\n").find(line => line.trim().startsWith("function hasSystemUpdate("))?.trim();
const statusClassSource = script.split("\n").find(line => line.trim().startsWith("function statusClass("))?.trim();
const statusLabelSource = script.split("\n").find(line => line.trim().startsWith("function statusLabel("))?.trim();
assert.ok(updateHelperSource && statusClassSource && statusLabelSource, "Update and status helpers must remain explicit and testable");
const statusHelpers = new Function(updateHelperSource + "\n" + statusClassSource + "\n" + statusLabelSource + "\nreturn { hasSystemUpdate, statusClass, statusLabel };")();
assert.strictEqual(statusHelpers.hasSystemUpdate({ status: "Смотрю", availableUpdate: "Нова серія" }), true);
assert.strictEqual(statusHelpers.hasSystemUpdate({ status: "Смотрю", availableUpdate: "" }), false);
assert.strictEqual(statusHelpers.hasSystemUpdate({ status: "Новые серии" }), true, "Legacy update status must remain discoverable");
assert.strictEqual(statusHelpers.hasSystemUpdate({ status: "Смотрю" }), false);
assert.strictEqual(statusHelpers.statusLabel("Не вышел"), "Не вийшов");
assert.strictEqual(statusHelpers.statusLabel("Ожидается хорошая озвучка"), "Очікується хороша озвучка");
assert.strictEqual(statusHelpers.statusClass("Не вышел"), "not-released");
assert.strictEqual(statusHelpers.statusClass("Ожидается хорошая озвучка"), "awaiting-dub");
assert.strictEqual(statusHelpers.statusLabel("Жду перевод"), "Очікую нові серії");
assert.strictEqual(statusHelpers.statusLabel("Жду следующий сезон"), "Очікую нові серії");
assert.strictEqual(statusHelpers.statusClass("Новые серии"), "update");
assert.strictEqual(statusHelpers.statusLabel("Брошено"), "Припинив перегляд (старий статус)");
assert.match(html, /data-status="Новые серии"><span class="nav-icon">☆<\/span>Оновлення HDRezka/, "Update navigation must be named as a system signal");
assert.match(html, /value="Новые серии" disabled/, "Legacy update status must not be selectable for new personal status changes");
assert.match(script, /if\(x\.status!==\"Новые серии\"\)/, "Legacy system status must be excluded from personal-status statistics");
assert.ok(script.includes('hasSystemUpdate(x)?\'<span class="pill update">Нові серії</span>\':(x.status!=="Новые серии"?'), "System update badge must replace, not accompany, the personal-status badge");
assert.doesNotMatch(script, /const update=hasSystemUpdate/, "Update detail text must not replace the concise system badge");
assert.match(script, /active===\"Новые серии\"\?hasSystemUpdate\(x\)/, "Update filter must use the dedicated system-update predicate");
const importParserStart = script.indexOf("function parseSavedHtml(");
const importParserEnd = script.indexOf("async function analyzeImport(", importParserStart);
assert.ok(importParserStart >= 0 && importParserEnd > importParserStart, "Saved HTML parser must remain isolated");
const importParserSource = script.slice(importParserStart, importParserEnd);
assert.doesNotMatch(importParserSource, /status\s*:/, "HDRezka import must not assign system events as personal status");
assert.match(importParserSource, /availableUpdate:nextText/, "HDRezka update text must remain a separate source-owned field");
assert.match(html, /data-status="Не вышел"/, "New not-released status must have its own sidebar filter");
assert.match(html, /data-status="Ожидается хорошая озвучка"/, "New dubbing-wait status must have its own sidebar filter");
assert.match(html, /<option value="Не вышел">/, "New not-released status must be selectable in the editor");
assert.match(html, /<option value="Ожидается хорошая озвучка">/, "New dubbing-wait status must be selectable in the editor");

assert.match(script, /outcome\.matchBy==="titleId"/, "Metadata preview must label titleId matching correctly");
assert.match(script, /Сравнение метаданных/, "Metadata preview must render old/new field comparisons");
assert.match(script, /esc\(d\.oldValue/, "Old metadata values must be escaped before rendering");
assert.match(script, /esc\(d\.newValue/, "New metadata values must be escaped before rendering");

console.log("Google Edition UI contract checks passed.");
