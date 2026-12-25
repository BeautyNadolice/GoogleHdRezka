const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const context = { Map, Set, Date, JSON, Object, String, Number, Array, Math, URL };
vm.createContext(context);
vm.runInContext(source + '\n;globalThis.__preview=previewMetadataHtmlEnrichment;', context);
const html = fs.readFileSync(path.join(__dirname, 'fixtures', 'doctor-stone.html'), 'utf8');
const parsedPage = context.parseHdrezkaMetadataHtml_(html);
context.readLibrary_ = () => ({ updatedAt: '2026-12-17T00:00:00.000Z', entries: [{
  id: 'local-existing', rezkaId: 'legacy-row-id', source: 'HDRezka', url: parsedPage.url,
  title: 'Old name', status: 'Смотрю', userProgress: { season: 2, episode: 3 }, note: 'keep', favorite: true
}] });
const result = context.__preview(html);
assert.strictEqual(result.ok, true);
assert.strictEqual(result.readOnly, true);
assert.strictEqual(result.libraryTotal, 1);
assert.strictEqual(result.outcome.outcome, 'matched_partial');
assert.strictEqual(result.outcome.matchBy, 'titleId');
assert.strictEqual(result.appendCount, 0);
assert.ok(result.changedFields.includes('title'));
assert.strictEqual(Object.prototype.hasOwnProperty.call(result.candidate, 'rezkaId'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(result.candidate, 'id'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(result, 'entries'), false);
assert.strictEqual(result.matchedTitle, 'Old name');
assert.deepStrictEqual(JSON.parse(JSON.stringify(result.fieldDiffs.find(x => x.field === 'title'))), {
  field: 'title', oldValue: 'Old name', newValue: parsedPage.title
});
assert.strictEqual(result.fieldDiffs.some(x => /status|userProgress|note|rating|favorite|dubbing/.test(x.field)), false);
const queryHtml = html.replace(parsedPage.url, parsedPage.url + '?preview=1');
const queryResult = context.__preview(queryHtml);
assert.strictEqual(queryResult.outcome.outcome, 'matched_partial');
assert.strictEqual(queryResult.outcome.matchBy, 'titleId');
assert.strictEqual(queryResult.matchedTitle, 'Old name');
context.readLibrary_ = () => ({ updatedAt: null, entries: [{ id: 'manual-1', source: 'Вручную', url: 'https://manual.example/title', title: 'Manual' }] });
const unmatched = context.__preview(html);
assert.strictEqual(unmatched.outcome.outcome, 'unmatched');
assert.strictEqual(unmatched.appendCount, 0);
assert.throws(() => context.__preview('<html></html>'), /METADATA_CANONICAL_URL_MISSING/);
assert.throws(() => context.__preview('x'.repeat(1500001)), /METADATA_HTML_TOO_LARGE/);
console.log('Read-only metadata HTML preview entry-point checks passed.');
