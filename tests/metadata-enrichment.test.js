const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

let source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
source += '\n;globalThis.__test={APP,previewMetadataEnrichment_,normalizeCanonicalMetadataUrl_};';
const context = { Map, Set, Date, JSON, Object, String, Number, Array, Math, URL };
vm.createContext(context);
vm.runInContext(source, context);
const { APP, previewMetadataEnrichment_, normalizeCanonicalMetadataUrl_ } = context.__test;

const base = [
  {
    id: 'local-1', rezkaId: '100', source: APP.SOURCE,
    url: 'https://hdrezka-home.tv/films/example.html',
    title: 'Old title', status: 'Смотрю', season: '', episode: '',
    totalEpisodes: '', note: 'keep note', rating: 8, favorite: true,
    customField: { keep: true }, dubbing: 'Selected dub'
  },
  {
    id: 'local-2', rezkaId: '200', source: APP.SOURCE,
    url: 'https://hdrezka-home.tv/series/example.html',
    title: 'Second title', status: 'Отложено'
  },
  {
    id: 'manual-1', source: 'Вручную',
    url: 'https://manual.example/title', title: 'Manual title'
  }
];

const result = previewMetadataEnrichment_(base, [{
  rezkaId: '100',
  title: 'Updated title',
  description: 'Verified synopsis',
  genres: ['Drama'],
  status: 'На потом',
  season: '3',
  episode: '7',
  totalEpisodes: 12,
  dubbing: 'Overwrite attempt',
  note: 'Overwrite attempt',
  rating: 1,
  favorite: false,
  url: 'https://attacker.example/replacement',
  unknownField: 'must not be copied'
}]);

assert.strictEqual(result.appendCount, 0);
assert.strictEqual(result.entries.length, 3);
assert.deepStrictEqual(result.entries.map(x => x.id), base.map(x => x.id));
assert.strictEqual(result.stats.matched, 1);
assert.strictEqual(result.stats.changed, 1);
assert.deepStrictEqual(result.outcomes[0].changedFields.sort(), ['description', 'genres', 'title']);
assert.strictEqual(result.entries[0].title, 'Updated title');
assert.strictEqual(result.entries[0].description, 'Verified synopsis');
assert.deepStrictEqual(result.entries[0].genres, ['Drama']);
assert.strictEqual(result.entries[0].status, 'Смотрю');
assert.strictEqual(result.entries[0].season, '');
assert.strictEqual(result.entries[0].episode, '');
assert.strictEqual(result.entries[0].totalEpisodes, '');
assert.strictEqual(result.entries[0].dubbing, 'Selected dub');
assert.strictEqual(result.entries[0].note, 'keep note');
assert.strictEqual(result.entries[0].rating, 8);
assert.strictEqual(result.entries[0].favorite, true);
assert.deepStrictEqual(result.entries[0].customField, { keep: true });
assert.strictEqual(result.entries[0].url, base[0].url);
assert.strictEqual(result.entries[0].unknownField, undefined);

// Exact canonical URL fallback is used only when rezkaId is absent.
const urlMatch = previewMetadataEnrichment_(base, [{
  url: 'https://HDREZKA-HOME.TV:443/films/example.html/#player',
  description: 'URL matched'
}]);
assert.strictEqual(urlMatch.outcomes[0].matchBy, 'canonicalUrl');
assert.strictEqual(urlMatch.entries[0].description, 'URL matched');

// Do not use a supplied but unmatched ID as an excuse to fall back to URL.
const noFallback = previewMetadataEnrichment_(base, [{
  rezkaId: 'not-found', url: base[0].url, description: 'must not merge'
}]);
assert.strictEqual(noFallback.stats.unmatched, 1);
assert.strictEqual(noFallback.entries[0].description, undefined);

// URL-only matching must not target a manual record.
const manualNotMatched = previewMetadataEnrichment_(base, [{
  url: base[2].url, description: 'must not touch manual'
}]);
assert.strictEqual(manualNotMatched.stats.unmatched, 1);
assert.strictEqual(manualNotMatched.entries[2].description, undefined);

// Ambiguous IDs and URLs are review outcomes, never automatic merges.
const duplicateId = base.concat([{ id: 'local-4', rezkaId: '100', source: APP.SOURCE, title: 'Duplicate ID' }]);
const ambiguousId = previewMetadataEnrichment_(duplicateId, [{ rezkaId: '100', title: 'Ambiguous' }]);
assert.strictEqual(ambiguousId.stats.ambiguous, 1);
assert.strictEqual(ambiguousId.entries[0].title, 'Old title');

const duplicateUrl = base.concat([{ id: 'local-5', source: APP.SOURCE, url: base[0].url, title: 'Duplicate URL' }]);
const ambiguousUrl = previewMetadataEnrichment_(duplicateUrl, [{ url: base[0].url, title: 'Ambiguous' }]);
assert.strictEqual(ambiguousUrl.stats.ambiguous, 1);

// Missing/blank/null/empty arrays do not clear existing metadata.
const preserve = previewMetadataEnrichment_([{
  id: 'x', rezkaId: 'x', source: APP.SOURCE,
  genres: ['Drama'], description: 'Existing', translators: [{ name: 'Dub' }]
}], [{
  rezkaId: 'x', genres: [], description: '', translators: null
}]);
assert.deepStrictEqual(preserve.entries[0].genres, ['Drama']);
assert.strictEqual(preserve.entries[0].description, 'Existing');
assert.deepStrictEqual(preserve.entries[0].translators, [{ name: 'Dub' }]);
assert.strictEqual(preserve.stats.unchanged, 1);

// One record cannot be targeted twice in a single preview batch.
const duplicatePatch = previewMetadataEnrichment_(base, [
  { rezkaId: '100', description: 'first' },
  { rezkaId: '100', description: 'second' }
]);
assert.strictEqual(duplicatePatch.stats.matched, 1);
assert.strictEqual(duplicatePatch.stats.duplicatePatchTarget, 1);
assert.strictEqual(duplicatePatch.entries[0].description, 'first');

// URL normalization is conservative and rejects unsafe/non-web URLs.
assert.strictEqual(
  normalizeCanonicalMetadataUrl_('HTTPS://Example.COM:443/path/#fragment'),
  'https://example.com/path'
);
assert.strictEqual(normalizeCanonicalMetadataUrl_('javascript:alert(1)'), null);
assert.strictEqual(normalizeCanonicalMetadataUrl_('https://user:pass@example.com/path'), null);

console.log('Metadata enrichment preview contract checks passed.');
