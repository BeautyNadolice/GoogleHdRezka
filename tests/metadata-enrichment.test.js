const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const toPlain = value => JSON.parse(JSON.stringify(value));

let source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
source += '\n;globalThis.__test={APP,mergeEntries_,normalizeImportedRecord_,previewMetadataEnrichment_,previewFranchiseCandidateHtml,normalizeCanonicalMetadataUrl_,isApprovedHdrezkaPageUrl_,parseHdrezkaMetadataHtml_,derivePublicProgressUpdate_,extractFirstHtmlBlockByAttribute_,extractHtmlBlocksByClass_,extractFirstTag_,htmlText_,scanHtmlTagTokens_,extractFirstHtmlBlock_};';
const context = { Map, Set, Date, JSON, Object, String, Number, Array, Math, URL };
vm.createContext(context);
vm.runInContext(source, context);
const { APP, previewMetadataEnrichment_, previewFranchiseCandidateHtml, normalizeCanonicalMetadataUrl_, isApprovedHdrezkaPageUrl_, parseHdrezkaMetadataHtml_ } = context.__test;

const base = [
  {
    id: 'local-1', rezkaId: '100', source: APP.SOURCE,
    url: 'https://hdrezka-home.tv/films/100-example.html',
    title: 'Old title', status: 'Смотрю', season: '', episode: '',
    totalEpisodes: '', note: 'keep note', rating: 8, favorite: true,
    customField: { keep: true }, dubbing: 'Selected dub'
  },
  {
    id: 'local-2', rezkaId: '200', source: APP.SOURCE,
    url: 'https://hdrezka-home.tv/series/200-example.html',
    title: 'Second title', status: 'Отложено'
  },
  {
    id: 'manual-1', source: 'Вручную',
    url: 'https://manual.example/title', title: 'Manual title'
  }
];

const result = previewMetadataEnrichment_(base, [{
  titleId: '100',
  url: 'https://hdrezka-home.tv/films/100-example.html',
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
  unknownField: 'must not be copied'
}]);

assert.strictEqual(result.appendCount, 0);
assert.strictEqual(result.entries.length, 3);
assert.deepStrictEqual(toPlain(result.entries.map(x => x.id)), base.map(x => x.id));
assert.strictEqual(result.stats.matched, 1);
assert.strictEqual(result.stats.changed, 1);
assert.deepStrictEqual(toPlain(result.outcomes[0].changedFields).sort(), ['description', 'genres', 'title']);
assert.strictEqual(result.entries[0].title, 'Updated title');
assert.strictEqual(result.entries[0].description, 'Verified synopsis');
assert.deepStrictEqual(toPlain(result.entries[0].genres), ['Drama']);
assert.strictEqual(result.entries[0].status, 'Смотрю');
assert.strictEqual(result.entries[0].season, '');
assert.strictEqual(result.entries[0].episode, '');
assert.strictEqual(result.entries[0].totalEpisodes, '');
assert.strictEqual(result.entries[0].dubbing, 'Selected dub');
assert.strictEqual(result.entries[0].note, 'keep note');
assert.strictEqual(result.entries[0].rating, 8);
assert.strictEqual(result.entries[0].favorite, true);
assert.deepStrictEqual(toPlain(result.entries[0].customField), { keep: true });
assert.strictEqual(result.entries[0].url, base[0].url);
assert.strictEqual(result.entries[0].unknownField, undefined);

// Exact canonical URL fallback is used only when titleId is absent.
const urlMatch = previewMetadataEnrichment_(base, [{
  url: 'https://HDREZKA-HOME.TV:443/films/100-example.html/#player',
  description: 'URL matched'
}]);
assert.strictEqual(urlMatch.outcomes[0].matchBy, 'canonicalUrl');
assert.strictEqual(urlMatch.entries[0].description, 'URL matched');

// titleId is derived from the canonical title URL, not from legacy rezkaId.
const differentLegacyId = [{
  id: 'local-different-legacy',
  rezkaId: 'legacy-row-777',
  source: APP.SOURCE,
  url: 'https://hdrezka-home.tv/films/100-example.html',
  title: 'Before'
}];
const titleIdWins = previewMetadataEnrichment_(differentLegacyId, [{
  titleId: '100',
  url: 'https://hdrezka-home.tv/films/100-example.html',
  title: 'Matched by title page identity'
}]);
assert.strictEqual(titleIdWins.stats.matched, 1);
assert.strictEqual(titleIdWins.entries[0].title, 'Matched by title page identity');
assert.strictEqual(titleIdWins.entries[0].rezkaId, 'legacy-row-777');
assert.strictEqual(titleIdWins.entries[0].id, 'local-different-legacy');

// A supplied titleId must agree with the numeric ID in the incoming URL.
const mismatch = previewMetadataEnrichment_(base, [{
  titleId: '999',
  url: base[0].url,
  description: 'must not merge'
}]);
assert.strictEqual(mismatch.stats.unmatched, 1);
assert.strictEqual(mismatch.outcomes[0].reason, 'titleId_url_mismatch');
assert.strictEqual(mismatch.entries[0].description, undefined);

// Non-numeric supplied IDs are rejected and cannot trigger URL fallback.
const invalidTitleId = previewMetadataEnrichment_(base, [{
  titleId: 'abc',
  url: base[0].url,
  description: 'must not merge'
}]);
assert.strictEqual(invalidTitleId.stats.unmatched, 1);
assert.strictEqual(invalidTitleId.outcomes[0].reason, 'titleId_url_mismatch');
assert.strictEqual(invalidTitleId.entries[0].description, undefined);

// Do not use a supplied but unmatched ID as an excuse to fall back to URL.
const noFallback = previewMetadataEnrichment_(base, [{
  titleId: '999', url: base[0].url, description: 'must not merge'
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
const duplicateId = base.concat([{ id: 'local-4', rezkaId: 'legacy-duplicate', source: APP.SOURCE, url: 'https://hdrezka-home.tv/films/100-duplicate-slug.html', title: 'Duplicate titleId' }]);
const ambiguousId = previewMetadataEnrichment_(duplicateId, [{ titleId: '100', url: base[0].url, title: 'Ambiguous' }]);
assert.strictEqual(ambiguousId.stats.ambiguous, 1);
assert.strictEqual(ambiguousId.entries[0].title, 'Old title');

const duplicateUrl = base.concat([{ id: 'local-5', source: APP.SOURCE, url: base[0].url, title: 'Duplicate URL' }]);
const ambiguousUrl = previewMetadataEnrichment_(duplicateUrl, [{ url: base[0].url, title: 'Ambiguous' }]);
assert.strictEqual(ambiguousUrl.stats.ambiguous, 1);

// Missing/blank/null/empty arrays do not clear existing metadata.
const preserve = previewMetadataEnrichment_([{
  id: 'x', rezkaId: 'legacy-x', source: APP.SOURCE,
  url: 'https://hdrezka-home.tv/films/7-x.html', genres: ['Drama'], description: 'Existing', translators: [{ name: 'Dub' }]
}], [{
  titleId: '7', url: 'https://hdrezka-home.tv/films/7-x.html', genres: [], description: '', translators: null
}]);
assert.deepStrictEqual(toPlain(preserve.entries[0].genres), ['Drama']);
assert.strictEqual(preserve.entries[0].description, 'Existing');
assert.deepStrictEqual(toPlain(preserve.entries[0].translators), [{ name: 'Dub' }]);
assert.strictEqual(preserve.stats.unchanged, 1);

// One record cannot be targeted twice in a single preview batch.
const duplicatePatch = previewMetadataEnrichment_(base, [
  { titleId: '100', url: base[0].url, description: 'first' },
  { titleId: '100', url: base[0].url, description: 'second' }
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
assert.strictEqual(isApprovedHdrezkaPageUrl_('https://hdrezka-home.tv/films/1-title.html'), true);
assert.strictEqual(isApprovedHdrezkaPageUrl_('https://www.hdrezka-home.tv/films/1-title.html'), true);
assert.strictEqual(isApprovedHdrezkaPageUrl_('https://rezka.ag/films/1-title.html'), true);
assert.strictEqual(isApprovedHdrezkaPageUrl_('http://hdrezka-home.tv/films/1-title.html'), false);
assert.strictEqual(isApprovedHdrezkaPageUrl_('https://sub.hdrezka-home.tv/films/1-title.html'), false);
assert.strictEqual(isApprovedHdrezkaPageUrl_('https://hdrezka-home.tv.attacker.example/films/1-title.html'), false);
assert.strictEqual(isApprovedHdrezkaPageUrl_('https://hdrezka.ac/films/1-title.html'), false);


const mergeBase = [{
  id: 'legacy-url-slug-90587',
  rezkaId: '90587',
  source: APP.SOURCE,
  url: 'https://hdrezka-home.tv/series/comedy/90587-example.html',
  title: 'Legacy title',
  status: 'Смотрю',
  userProgress: { season: 2, episode: 4, updatedAt: '2026-12-01T10:00:00.000Z' },
  note: 'Personal note',
  rating: 9,
  customField: { keep: 'yes' }
}];
const migratedIdMerge = context.__test.mergeEntries_(mergeBase, [{
  id: 244687538,
  rezkaId: '244687538',
  source: APP.SOURCE,
  url: 'https://HDREZKA-HOME.TV:443/series/comedy/90587-example.html#player',
  title: 'Current title',
  poster: 'https://static.example/poster.jpg'
}]);
assert.strictEqual(migratedIdMerge.stats.added, 0);
assert.strictEqual(migratedIdMerge.stats.updated, 1);
assert.strictEqual(migratedIdMerge.entries.length, 1);
assert.strictEqual(migratedIdMerge.entries[0].id, 'legacy-url-slug-90587');
assert.strictEqual(migratedIdMerge.entries[0].rezkaId, '244687538');
assert.strictEqual(migratedIdMerge.entries[0].title, 'Current title');
assert.strictEqual(migratedIdMerge.entries[0].status, 'Смотрю');
assert.deepStrictEqual(toPlain(migratedIdMerge.entries[0].userProgress), mergeBase[0].userProgress);
assert.strictEqual(migratedIdMerge.entries[0].note, 'Personal note');
assert.strictEqual(migratedIdMerge.entries[0].rating, 9);
assert.deepStrictEqual(toPlain(migratedIdMerge.entries[0].customField), { keep: 'yes' });

// Exact ID match remains primary even when URL is not supplied.
const exactIdMerge = context.__test.mergeEntries_(mergeBase, [{
  id: '90587', rezkaId: '90587', title: 'Same identity', source: APP.SOURCE
}]);
assert.strictEqual(exactIdMerge.stats.added, 0);
assert.strictEqual(exactIdMerge.stats.updated, 1); // The legacy row is normalized with the default kind; it is still matched, not appended.

// A URL matching more than one HDRezka record is a hard stop, never an append.
const ambiguousMergeBase = mergeBase.concat([{
  id: 'legacy-duplicate', rezkaId: 'other-id', source: APP.SOURCE,
  url: mergeBase[0].url, title: 'Duplicate URL'
}]);
assert.throws(() => context.__test.mergeEntries_(ambiguousMergeBase, [{
  id: 'new-row-id', rezkaId: 'new-row-id', url: mergeBase[0].url,
  title: 'Incoming'
}]), /Неоднозначное сопоставление по URL/);

// Conflicting ID and URL identities are rejected instead of merging the wrong title.
const conflictBase = mergeBase.concat([{
  id: 'other-local', rezkaId: 'other-id', source: APP.SOURCE,
  url: 'https://hdrezka-home.tv/films/other.html', title: 'Other'
}]);
assert.throws(() => context.__test.mergeEntries_(conflictBase, [{
  id: '90587', rezkaId: '90587',
  url: 'https://hdrezka-home.tv/films/other.html', title: 'Conflict'
}]), /Конфликт идентичности импорта/);

// Two incoming identities may not silently target one existing title by URL.
assert.throws(() => context.__test.mergeEntries_(mergeBase, [
  { id: 'new-id-a', rezkaId: 'new-id-a', url: mergeBase[0].url, title: 'A' },
  { id: 'new-id-b', rezkaId: 'new-id-b', url: mergeBase[0].url, title: 'B' }
]), /Несколько входящих записей указывают на одну запись/);

console.log('Metadata enrichment preview contract checks passed.');


const fixtureDir = path.join(__dirname, 'fixtures');
const doctorHtml = fs.readFileSync(path.join(fixtureDir, 'doctor-stone.html'), 'utf8');
const scannerEdgeHtml = '<main class="b-post" data-note="quoted > character">' +
  '<!-- fake closing tag </main> must be ignored -->' +
  '<div class="void-like" />' +
  '<div class="b-post__description_text">Full <b>visible</b> synopsis</div>' +
  '<meta itemprop="description" content="Short fallback">' +
  '</main>';
const scannerEdge = parseHdrezkaMetadataHtml_(scannerEdgeHtml);

const quotedTagHtml = '<section data-x="one > two"><!-- <article data-kind="fake"></article> -->' +
  '<article class="entry" data-kind="real"><img src="x > y" /></article>' +
  '<article class="entry" data-kind="second"></article></section>';
assert.strictEqual(
  context.__test.extractFirstHtmlBlockByAttribute_(quotedTagHtml, 'data-x', 'one > two').indexOf('</section>') > -1,
  true
);
assert.strictEqual(context.__test.extractHtmlBlocksByClass_(quotedTagHtml, 'entry', 'article').length, 2);
assert.ok(context.__test.extractFirstTag_(quotedTagHtml, 'img').includes('src="x > y"'));
assert.strictEqual(context.__test.htmlText_('<span title="x > y">Visible &amp; text</span><!-- hidden -->'), 'Visible & text');

const scriptEdgeHtml = '<main class="b-post"><script>const fake = "</main><div>";</script>' +
  '<div class="b-post__title"><h1 itemprop="name">Script-safe title</h1></div></main>';
const scriptTokens = context.__test.scanHtmlTagTokens_(scriptEdgeHtml);
assert.deepStrictEqual(toPlain(scriptTokens.map(token => [token.tagName, token.closing])), [
  ['main', false], ['script', false], ['script', true],
  ['div', false], ['h1', false], ['h1', true], ['div', true], ['main', true]
]);
const scriptMain = context.__test.extractFirstHtmlBlock_(scriptEdgeHtml, 'main', 'b-post');
assert.ok(scriptMain.includes('Script-safe title'));
const scriptEdge = parseHdrezkaMetadataHtml_(scriptEdgeHtml);
assert.strictEqual(scriptEdge.title, 'Script-safe title');


assert.strictEqual(scannerEdge.description, 'Full visible synopsis');

const filmHtml = fs.readFileSync(path.join(fixtureDir, 'amziah-king-film.html'), 'utf8');
const doctorRelationsHtml = fs.readFileSync(path.join(fixtureDir, 'doctor-stone-relations.html'), 'utf8');
const graceOfGodsTv1Html = fs.readFileSync(path.join(fixtureDir, 'by-the-grace-of-the-gods-tv1-relations.html'), 'utf8');
const divWrappedDoctorHtml = doctorHtml
  .replace('<main class="b-post"', '<div class="b-post"')
  .replace('</main>', '</div>');
const divWrappedDoctor = parseHdrezkaMetadataHtml_(divWrappedDoctorHtml);
assert.strictEqual(divWrappedDoctor.title, 'Доктор Стоун: Научное будущее [ТВ-4]');
assert.strictEqual(divWrappedDoctor.imdbRating, 8.1);

// Confirmed source fields on the unreleased-film fixtures: prefer schema
// description and preserve the explicit release-status wording verbatim.
const futureReleaseHtml = '<main class="b-post">' +
  '<meta itemprop="description" content="Full synopsis &amp; details">' +
  '<meta property="og:description" content="Short synopsis">' +
  '<div class="b-post__status_wrapper"><div class="b-post__go_status">Ожидаем фильм в хорошем качестве...</div></div>' +
  '</main>';
const futureRelease = parseHdrezkaMetadataHtml_(futureReleaseHtml);
assert.strictEqual(futureRelease.description, 'Full synopsis & details');
assert.strictEqual(futureRelease.releaseState, 'Ожидаем фильм в хорошем качестве...');

const doctor = parseHdrezkaMetadataHtml_(doctorHtml, { expectedRezkaId: '76759' });
assert.strictEqual(doctor.rezkaId, '76759');
assert.strictEqual(doctor.title, 'Доктор Стоун: Научное будущее [ТВ-4]');
assert.strictEqual(doctor.original, 'Dr. Stone: Science Future');
assert.strictEqual(doctor.imdbRating, 8.1);
assert.strictEqual(doctor.releaseDate, '9 января 2025 года');
assert.strictEqual(doctor.releaseYear, 2025);
assert.strictEqual(doctor.country, 'Япония');
assert.deepStrictEqual(toPlain(doctor.genres), ['Приключения', 'Фантастика', 'Боевики']);
assert.strictEqual(doctor.quality, '720p');
assert.strictEqual(doctor.ageRating, '18+');
assert.strictEqual(doctor.duration, '24 мин.');
assert.strictEqual(doctor.poster, 'https://static.hdrezka.ac/i/2025/1/10/w94b09fd1b942uu14t24p.png');
assert.strictEqual(Object.prototype.hasOwnProperty.call(doctor, 'rating'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(doctor, 'kinopoisk'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(doctor, 'trailerUrl'), false);

const film = parseHdrezkaMetadataHtml_(filmHtml);
assert.strictEqual(film.title, 'Соперники Амзиа Кинга / Гнев улья');
assert.strictEqual(film.original, 'The Rivals of Amziah King');
assert.strictEqual(film.imdbRating, 6.5);
assert.strictEqual(film.poster, 'https://static.hdrezka.ac/i/2026/9/17/r855393ce8d9axl34h83l.jpg');
assert.strictEqual(film.translators.length, 7);
assert.deepStrictEqual(
  toPlain(film.translators.map(item => item.translatorId)),
  ['111', '355', '376', '673', '565', '628', '238']
);
assert.strictEqual(film.translators[0].premium, true);
assert.strictEqual(film.translators[4].active, true);
assert.strictEqual(film.translators[5].premium, false);
assert.strictEqual(film.translators[5].language, 'Украинский');

assert.strictEqual(film.translators[6].name, 'Оригинал (+субтитры)');
assert.strictEqual(film.translators[6].premium, true);

const doctorRelations = parseHdrezkaMetadataHtml_(doctorRelationsHtml);
assert.deepStrictEqual(
  toPlain(doctorRelations.translators.map(item => item.translatorId)),
  ['111', '56', '19', '115', '608', '238']
);
assert.strictEqual(doctorRelations.translators[2].active, true);
assert.strictEqual(Object.prototype.hasOwnProperty.call(doctorRelations, 'translationPopularity'), false);
assert.strictEqual(doctorRelations.franchiseUrl, 'https://hdrezka-home.tv/franchises/1454-vse-chasti-anime-doktor-stoun/');
assert.strictEqual(doctorRelations.franchiseParts.length, 5);
assert.strictEqual(doctorRelations.franchiseParts[0].title, 'Доктор Стоун: Научное будущее [ТВ-4]');
assert.strictEqual(doctorRelations.franchiseParts[0].sourceOrder, 5);
assert.strictEqual(doctorRelations.franchiseParts[0].year, 2025);
assert.strictEqual(doctorRelations.franchiseParts[0].current, true);
assert.strictEqual(Object.prototype.hasOwnProperty.call(doctorRelations.franchiseParts[0], 'url'), false);
assert.strictEqual(doctorRelations.franchiseParts[1].sourceOrder, 4);
assert.strictEqual(doctorRelations.franchiseParts[1].year, 2023);
assert.strictEqual(doctorRelations.franchiseParts[1].url, 'https://hdrezka-home.tv/animation/adventures/56426-doktor-stoun-novyy-svet-tv-3-2023.html');

assert.strictEqual(Object.prototype.hasOwnProperty.call(film, 'kinopoisk'), false);
assert.throws(() => parseHdrezkaMetadataHtml_(''), /HDREZKA_HTML_INVALID/);
const unsafeUrl = parseHdrezkaMetadataHtml_('<main class="b-post"><meta itemprop="url" content="https://attacker.example/title"></main>');
assert.strictEqual(Object.prototype.hasOwnProperty.call(unsafeUrl, 'url'), false);

// Real-page-derived sanitized series fixture: translators and franchise link
// are verified; season/episode DOM is not part of this metadata parser contract.
const graceOfGodsTv1 = parseHdrezkaMetadataHtml_(graceOfGodsTv1Html);
assert.deepStrictEqual(
  toPlain(graceOfGodsTv1.translators.map(item => item.translatorId)),
  ['105', '19', '238']
);
assert.deepStrictEqual(
  toPlain(graceOfGodsTv1.translators.map(item => item.name)),
  ['StudioBand', 'AniLibria', 'Оригинал (+субтитры)']
);
assert.strictEqual(graceOfGodsTv1.translators[0].active, true);
assert.strictEqual(graceOfGodsTv1.translators[1].active, false);
assert.strictEqual(graceOfGodsTv1.translators[2].active, false);
assert.ok(graceOfGodsTv1.translators.every(item => item.premium === false));
assert.strictEqual(
  graceOfGodsTv1.franchiseUrl,
  'https://hdrezka-home.tv/franchises/2815-vse-chasti-anime-izbrannyy-bogami/'
);
assert.strictEqual(Object.prototype.hasOwnProperty.call(graceOfGodsTv1, 'franchiseParts'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(graceOfGodsTv1, 'translationPopularity'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(graceOfGodsTv1, 'kinopoisk'), false);

const richRelationsHtml = '<head><meta property="og:url" content="https://hdrezka-home.tv/anime/two.html"></head><main class="b-post">' +
  '<div id="translators-list">' +
    '<div class="b-translator__item active" data-translator_id="111" title="HDrezka Studio"><span class="b-prem_translator">Premium</span></div>' +
    '<div class="b-translator__item" data-translator_id="222" title="Украинский двухголосый"><img alt="Украинский"></div>' +
  '</div>' +
  '<span class="b-rgstats__help" title="&lt;div class=&quot;b-rgstats__list_item&quot;&gt;&lt;span class=&quot;title&quot;&gt;AniLibria&lt;/span&gt;&lt;span class=&quot;count&quot;&gt;50.91%&lt;/span&gt;&lt;/div&gt;&lt;div class=&quot;b-rgstats__list_item&quot;&gt;&lt;span class=&quot;title&quot;&gt;HDrezka Studio&lt;/span&gt;&lt;span class=&quot;count&quot;&gt;25.42%&lt;/span&gt;&lt;/div&gt;"></span>' +
  '<a class="b-post__franchise_link_title" href="https://hdrezka-home.tv/franchises/1454-doctor-stone/"></a>' +
  '<div class="b-post__partcontent">' +
    '<div class="b-post__partcontent_item"><div class="td num">1</div><div class="td title"><a href="https://hdrezka-home.tv/anime/one.html">Doctor Stone TV4</a></div><div class="td year">2025</div><div class="td rating">9.1</div></div>' +
    '<div class="b-post__partcontent_item current"><div class="td num">2</div><div class="td title">Doctor Stone TV5</div><div class="td year">2027</div><div class="td rating">9.8</div></div>' +
  '</div>' +
  '<table class="b-post__info"><tr><td class="l">Из серии:</td><td>Аниме 2027 года</td></tr></table>' +
'</main>';
const richRelations = parseHdrezkaMetadataHtml_(richRelationsHtml);
assert.strictEqual(richRelations.translators.length, 2);
assert.strictEqual(richRelations.translators[0].translatorId, '111');
assert.strictEqual(richRelations.translators[0].premium, true);
assert.strictEqual(richRelations.translators[0].active, true);
assert.strictEqual(richRelations.translators[1].language, 'Украинский');
assert.deepStrictEqual(toPlain(richRelations.translationPopularity), [
  { name: 'AniLibria', percentage: 50.91, rank: 1 },
  { name: 'HDrezka Studio', percentage: 25.42, rank: 2 }
]);
assert.strictEqual(richRelations.franchiseUrl, 'https://hdrezka-home.tv/franchises/1454-doctor-stone/');
assert.strictEqual(richRelations.franchiseParts.length, 2);
assert.strictEqual(richRelations.franchiseParts[0].title, 'Doctor Stone TV4');
assert.strictEqual(richRelations.franchiseParts[0].sourceOrder, 1);
assert.strictEqual(richRelations.franchiseParts[0].year, 2025);
assert.strictEqual(richRelations.franchiseParts[0].url, 'https://hdrezka-home.tv/anime/one.html');
assert.strictEqual(richRelations.franchiseParts[0].current, false);
assert.strictEqual(richRelations.franchiseParts[1].current, true);
assert.strictEqual(richRelations.franchiseParts[1].url, 'https://hdrezka-home.tv/anime/two.html');
assert.strictEqual(Object.prototype.hasOwnProperty.call(richRelations.franchiseParts[0], 'rating'), false);


 
// Real-page-derived sanitized cartoon fixture: shared title metadata and the
// franchise URL are confirmed. The source page also has season/episode controls,
// but this parser does not extract navigation/progress, translator options or
// franchise parts from this cartoon template.
const hortonHtml = fs.readFileSync(path.join(fixtureDir, 'horton-cartoon.html'), 'utf8');
const horton = parseHdrezkaMetadataHtml_(hortonHtml);
assert.strictEqual(horton.title, 'Хортон');
assert.strictEqual(horton.original, "Dr. Seuss's Horton!");
assert.strictEqual(horton.imdbRating, 6.6);
assert.strictEqual(horton.releaseYear, 2025);
assert.deepStrictEqual(toPlain(horton.genres), [
  'Приключения', 'Комедии', 'Фэнтези', 'Мюзиклы',
  'Семейные', 'Детские', 'Мультсериалы', 'Зарубежные'
]);
assert.strictEqual(horton.country, 'США, Ирландия');
assert.strictEqual(horton.quality, '720p');
assert.strictEqual(horton.ageRating, '0+ можно смотреть всей семьей');
assert.strictEqual(horton.duration, '21 мин.');
assert.strictEqual(horton.franchiseUrl, 'https://hdrezka-home.tv/franchises/4249-vse-chasti-multfilma-horton/');
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton, 'translators'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton, 'translationPopularity'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton, 'franchiseParts'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton, 'season'), false);
assert.deepStrictEqual(toPlain(horton.selectedEpisode), {
  seasonNumber: 2,
  episodeNumber: 6,
  title: 'Рыбка не в своей стихии / Путешествие с икотой',
  originalTitle: 'Fish Out of Water/Hiccup Trip',
  releaseDate: '5 мая 2026',
  available: true
});
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton.selectedEpisode, 'id'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton.selectedEpisode, 'watched'), false);

assert.strictEqual(horton.episodeSchedule.length, 5);
assert.deepStrictEqual(toPlain(horton.episodeSchedule.map(item => [
  item.positionLabel, item.seasonNumber || null, item.episodeNumber || null,
  item.releaseYear || null, item.releaseDate || null, item.available, item.selected
])), [
  ['2026 сезон 1 серия', null, 1, 2026, null, null, false],
  ['2025 сезон 1 серия', null, 1, 2025, '4 ноября 2025', null, false],
  ['2 сезон 6 серия', 2, 6, null, '5 мая 2026', true, true],
  ['2 сезон 5 серия', 2, 5, null, '5 мая 2026', true, false],
  ['1 сезон 7 серия', 1, 7, null, '7 октября 2025', true, false]
]);
assert.strictEqual(horton.episodeSchedule[2].title, 'Рыбка не в своей стихии / Путешествие с икотой');
assert.strictEqual(horton.episodeSchedule[2].originalTitle, 'Fish Out of Water/Hiccup Trip');
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton.episodeSchedule[0], 'available'), false, 'A scheduled year-prefixed row without an explicit marker must remain unknown');
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton.episodeSchedule[1], 'available'), false, 'A schedule row without an explicit availability marker must remain unknown');
assert.ok(horton.episodeSchedule.every(item => !Object.prototype.hasOwnProperty.call(item, 'id')));
assert.ok(horton.episodeSchedule.every(item => !Object.prototype.hasOwnProperty.call(item, 'watched')));


assert.deepStrictEqual(toPlain(horton.seasonNavigation.map(s => [s.seasonNumber, s.selected, s.episodeCount, s.episodes.map(e => [e.episodeNumber, e.selected, e.quality])])), [
  [1, false, 7, [[1,false,null],[2,false,null],[3,false,null],[4,false,null],[5,false,null],[6,false,null],[7,false,null]]],
  [2, true, 6, [[1,false,null],[2,false,null],[3,false,null],[4,false,null],[5,false,null],[6,true,'480p']]]
]);
assert.ok(horton.seasonNavigation.every(season => season.episodes.every(item => !Object.prototype.hasOwnProperty.call(item, 'available') && !Object.prototype.hasOwnProperty.call(item, 'playable'))), 'Episode selector membership and selected CDN quality must not be interpreted as availability or playability');
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton, 'episode'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton, 'totalEpisodes'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(horton, 'kinopoisk'), false);

console.log('HDRezka sanitized fixture parser checks passed.');


// Real-page-derived second cartoon fixture: this page has no visible IMDb
// score, no franchise link and no translator list. Do not synthesize them.
const kisMeowHtml = fs.readFileSync(path.join(fixtureDir, 'kis-meow-cartoon.html'), 'utf8');
const kisMeow = parseHdrezkaMetadataHtml_(kisMeowHtml);
assert.strictEqual(kisMeow.title, 'Кис-Мяу / Кис Мяу');
assert.strictEqual(kisMeow.original, 'GotchuCatchu');
assert.strictEqual(kisMeow.description, 'Три кошечки-соседки болтают о любви, парнях и моде. Пикантные истории и настоящая женская дружба.');
assert.strictEqual(kisMeow.releaseDate, '29 ноября 2024 года');
assert.strictEqual(kisMeow.releaseYear, 2024);
assert.strictEqual(kisMeow.country, 'Корея Южная');
assert.deepStrictEqual(toPlain(kisMeow.genres), [
  'Комедии', 'Мелодрамы', 'Для взрослых', 'Мультсериалы', 'Зарубежные'
]);
assert.strictEqual(kisMeow.quality, '720p');
assert.strictEqual(kisMeow.ageRating, '18+ только для взрослых');
assert.strictEqual(kisMeow.duration, '5 мин.');
assert.strictEqual(Object.prototype.hasOwnProperty.call(kisMeow, 'imdbRating'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(kisMeow, 'translators'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(kisMeow, 'franchiseUrl'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(kisMeow, 'franchiseParts'), false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(kisMeow, 'translationPopularity'), false);
assert.strictEqual(kisMeow.seasonNavigation.length, 1);
assert.strictEqual(kisMeow.seasonNavigation[0].seasonNumber, 1);
assert.strictEqual(kisMeow.seasonNavigation[0].selected, true);
assert.strictEqual(kisMeow.seasonNavigation[0].episodeCount, 31);
assert.strictEqual(kisMeow.seasonNavigation[0].episodes[0].selected, true);
assert.strictEqual(kisMeow.seasonNavigation[0].episodes[30].episodeNumber, 31);
assert.strictEqual(kisMeow.seasonNavigation[0].episodes[30].selected, false);
assert.ok(kisMeow.seasonNavigation[0].episodes.every(item => !Object.prototype.hasOwnProperty.call(item, 'available') && !Object.prototype.hasOwnProperty.call(item, 'playable')), 'Cartoon selector entries are catalogue navigation, not verified playback availability');
assert.strictEqual(Object.prototype.hasOwnProperty.call(kisMeow, 'kinopoisk'), false);

assert.strictEqual(kisMeow.episodeSchedule.length, 2);
assert.deepStrictEqual(toPlain(kisMeow.episodeSchedule.map(item => [
  item.seasonNumber, item.episodeNumber, item.title, item.originalTitle,
  item.releaseDate, item.available, item.selected
])), [
  [1, 31, 'Любовное происшествие', 'Lovestruck', '2024', true, true],
  [1, 30, 'Кошкин дом', 'Hell Hath No Fury', '2024', true, false]
]);
assert.ok(kisMeow.episodeSchedule.every(item => !Object.prototype.hasOwnProperty.call(item, 'id')));
assert.ok(kisMeow.episodeSchedule.every(item => !Object.prototype.hasOwnProperty.call(item, 'watched')));



const franchiseCandidateHtml = `
<!doctype html><html><head><meta property="og:url" content="https://rezka.ag/animation/adventures/56426-doctor-stone.html"></head>
<body><main class="b-post">
<div class="b-post__title">Doctor Stone: New World</div>
<div class="b-post__origtitle">Dr. Stone</div>
<div class="b-sidecover"><a href="https://img.example/poster.jpg"><img src="https://img.example/poster-small.jpg"></a></div>
<div class="b-post__description_text">A verified synopsis.</div>
<table class="b-post__info"><tr><td class="l">Дата выхода:</td><td>2025</td></tr><tr><td class="l">Страна:</td><td>Япония</td></tr></table>
</main></body></html>`;
const candidatePreview = previewFranchiseCandidateHtml(
  franchiseCandidateHtml,
  "https://hdrezka-home.tv/animation/adventures/56426-doctor-stone.html",
  "56426"
);
assert.strictEqual(candidatePreview.ok, true);
assert.strictEqual(candidatePreview.readOnly, true);
assert.strictEqual(candidatePreview.candidate.rezkaId, "56426");
assert.strictEqual(candidatePreview.candidate.title, "Doctor Stone: New World");
assert.strictEqual(candidatePreview.candidate.original, "Dr. Stone");
assert.strictEqual(candidatePreview.candidate.description, "A verified synopsis.");
assert.strictEqual(candidatePreview.identity.rezkaId, "56426");
assert.ok(candidatePreview.completeness.present.includes("title"));
assert.ok(candidatePreview.completeness.optionalMissing.includes("kind"));
assert.ok(!candidatePreview.completeness.missing.includes("kind"));
assert.throws(() => previewFranchiseCandidateHtml(
  franchiseCandidateHtml,
  "https://hdrezka-home.tv/animation/adventures/99999-other.html",
  "99999"
), /FRANCHISE_ID_MISMATCH/);
assert.throws(() => previewFranchiseCandidateHtml(
  franchiseCandidateHtml,
  "https://evil.example/animation/adventures/56426-doctor-stone.html",
  "56426"
), /FRANCHISE_EXPECTED_URL_INVALID/);
assert.throws(() => previewFranchiseCandidateHtml(
  "<html><body><main class='b-post'><div class='b-post__title'>No canonical</div></main></body></html>",
  "https://rezka.ag/animation/adventures/56426-doctor-stone.html",
  "56426"
), /FRANCHISE_CANONICAL_MISSING/);


// Sanitized real-page fixture: A Returner's Magic Should Be Special TV2.
// Personal watch-action IDs and account-specific controls are intentionally removed.
const returnersHtml = fs.readFileSync(path.join(fixtureDir, 'returners-magic-tv2.html'), 'utf8');
const returners = parseHdrezkaMetadataHtml_(returnersHtml);
assert.strictEqual(returners.url, 'https://hdrezka-home.tv/animation/fantasy/93021-magiya-vernuvshegosya-dolzhna-byt-osobennoy-tv-2-2026.html');
assert.strictEqual(returners.title, 'Магия вернувшегося должна быть особенной [ТВ-2]');
assert.strictEqual(returners.original, 'Kikansha no Mahou wa Tokubetsu desu 2 / A Returner\'s Magic Should Be Special 2');
assert.strictEqual(returners.poster, 'https://static.hdrezka.ac/i/2026/10/8/i6c961c493337or42c62l.jpg');
assert.ok(returners.description.startsWith('В далеком будущем большая часть человечества'));
assert.strictEqual(returners.imdbRating, 6.8);
assert.strictEqual(returners.releaseYear, 2026);
assert.strictEqual(returners.country, 'Япония, Корея Южная');
assert.deepStrictEqual(toPlain(returners.genres), ['Фэнтези', 'Боевики', 'Приключения', 'Этти']);
assert.strictEqual(returners.quality, '720p');
assert.strictEqual(returners.duration, '24 мин.');
assert.strictEqual(returners.translators.length, 5);
assert.strictEqual(returners.translators[0].name, 'AniLibria');
assert.strictEqual(returners.translators[0].active, true);
assert.strictEqual(returners.translators[3].language, 'Украинский');
assert.strictEqual(Object.prototype.hasOwnProperty.call(returners, 'translationPopularity'), false);
assert.strictEqual(returners.franchiseUrl, 'https://hdrezka-home.tv/franchises/4736-vse-chasti-anime-magiya-vernuvshegosya-dolzhna-byt-osobennoy/');
assert.strictEqual(returners.franchiseParts.length, 2);
assert.strictEqual(returners.franchiseParts[0].current, true);
assert.strictEqual(returners.franchiseParts[0].url, returners.url);
assert.strictEqual(returners.franchiseParts[1].url, 'https://hdrezka-home.tv/animation/fantasy/62552-magiya-vernuvshegosya-dolzhna-byt-osobennoy-2023.html');
assert.strictEqual(returners.seasonNavigation.length, 1);
assert.strictEqual(returners.seasonNavigation[0].seasonNumber, 2);
assert.strictEqual(returners.seasonNavigation[0].episodeCount, 10);
assert.strictEqual(returners.seasonNavigation[0].episodes[9].episodeNumber, 10);
assert.strictEqual(returners.seasonNavigation[0].episodes[9].selected, true);
assert.ok(returners.seasonNavigation[0].episodes.every(item => !Object.prototype.hasOwnProperty.call(item, 'available') && !Object.prototype.hasOwnProperty.call(item, 'playable')), 'Anime selector entries do not establish playback availability; use explicit schedule markers for that evidence');
assert.deepStrictEqual(toPlain(returners.selectedEpisode), {
  seasonNumber: 2,
  episodeNumber: 10,
  title: 'Штурм подземелья',
  originalTitle: 'Dungeon Attack',
  releaseDate: '10 декабря 2026',
  available: true
});
assert.strictEqual(returners.episodeSchedule.length, 3);
assert.strictEqual(returners.episodeSchedule[0].episodeNumber, 12);
assert.strictEqual(Object.prototype.hasOwnProperty.call(returners.episodeSchedule[0], 'available'), false, 'Future episode 12 has no explicit available marker');
assert.strictEqual(Object.prototype.hasOwnProperty.call(returners.episodeSchedule[1], 'available'), false, 'Future episode 11 has no explicit available marker');
assert.strictEqual(returners.episodeSchedule[2].selected, true);
assert.strictEqual(returners.episodeSchedule[2].available, true);
assert.strictEqual(Object.prototype.hasOwnProperty.call(returners, 'kind'), false);

console.log('Real-page metadata fixture checks passed.');

console.log('Franchise candidate HTML preview checks passed.');

// End-to-end in-memory pipeline: parse a sanitized real-page fixture, preview
// metadata enrichment against an existing library record, and verify that
// source metadata is added without changing any personal fields or identity.
// This deliberately stops before every persistence/write function.
const integratedSource = parseHdrezkaMetadataHtml_(returnersHtml, { expectedRezkaId: '93021' });
const integratedOriginal = {
  id: 'existing-returners',
  rezkaId: '93021',
  source: APP.SOURCE,
  url: 'https://hdrezka-home.tv/animation/fantasy/93021-magiya-vernuvshegosya-dolzhna-byt-osobennoy-tv-2-2026.html',
  title: 'Старое название',
  status: 'Смотрю',
  season: '1',
  episode: '9',
  totalEpisodes: '10',
  dubbing: 'Моя выбранная озвучка',
  note: 'Личная заметка — сохранить',
  rating: 9,
  favorite: true,
  watchedAt: '2026-11-30T10:00:00.000Z',
  lastViewedAt: '2026-12-01T10:00:00.000Z',
  customUserData: { pinned: true, source: 'manual' }
};
const integratedBefore = JSON.stringify(integratedOriginal);
integratedSource.titleId = '93021';
const integratedPreview = previewMetadataEnrichment_(
  [integratedOriginal],
  [integratedSource]
);
assert.strictEqual(integratedPreview.appendCount, 0, 'Metadata enrichment must not add a new library record');
assert.strictEqual(integratedPreview.entries.length, 1, 'The library record count must remain unchanged');
assert.strictEqual(integratedPreview.stats.matched, 1, 'The parsed page must match the existing record by HDRezka ID');
assert.strictEqual(integratedPreview.stats.changed, 1, 'The parsed page should produce a metadata-only update');
const integratedRecord = integratedPreview.entries[0];
assert.strictEqual(integratedRecord.id, 'existing-returners');
assert.strictEqual(integratedRecord.rezkaId, '93021');
assert.strictEqual(integratedRecord.url, integratedOriginal.url, 'The canonical library URL must not be replaced by metadata preview');
assert.strictEqual(integratedRecord.title, 'Магия вернувшегося должна быть особенной [ТВ-2]');
assert.strictEqual(integratedRecord.original, "Kikansha no Mahou wa Tokubetsu desu 2 / A Returner's Magic Should Be Special 2");
assert.strictEqual(integratedRecord.imdbRating, 6.8);
assert.strictEqual(integratedRecord.translators.length, 5);
assert.strictEqual(integratedRecord.franchiseParts.length, 2);
assert.strictEqual(integratedRecord.seasonNavigation[0].episodeCount, 10);
assert.strictEqual(integratedRecord.selectedEpisode.episodeNumber, 10);
assert.strictEqual(integratedRecord.episodeSchedule.length, 3);
assert.strictEqual(integratedRecord.status, 'Смотрю');
assert.strictEqual(integratedRecord.season, '1');
assert.strictEqual(integratedRecord.episode, '9');
assert.strictEqual(integratedRecord.totalEpisodes, '10');
assert.strictEqual(integratedRecord.dubbing, 'Моя выбранная озвучка');
assert.strictEqual(integratedRecord.note, 'Личная заметка — сохранить');
assert.strictEqual(integratedRecord.rating, 9);
assert.strictEqual(integratedRecord.favorite, true);
assert.strictEqual(integratedRecord.watchedAt, '2026-11-30T10:00:00.000Z');
assert.strictEqual(integratedRecord.lastViewedAt, '2026-12-01T10:00:00.000Z');
assert.deepStrictEqual(toPlain(integratedRecord.customUserData), { pinned: true, source: 'manual' });
assert.strictEqual(JSON.stringify(integratedOriginal), integratedBefore, 'Preview must not mutate the input library object');
const integratedChangedFields = toPlain(integratedPreview.outcomes[0].changedFields).sort();
assert.deepStrictEqual(
  integratedChangedFields,
  ['country', 'description', 'duration', 'episodeSchedule', 'franchiseParts', 'franchiseUrl', 'genres', 'imdbRating', 'original', 'poster', 'quality', 'releaseDate', 'releaseYear', 'seasonNavigation', 'selectedEpisode', 'title', 'translators'].sort(),
  'The parser-to-preview pipeline should update exactly the source-owned fields present in this fixture'
);
assert.ok(!integratedChangedFields.includes('status'));
assert.ok(!integratedChangedFields.includes('season'));
assert.ok(!integratedChangedFields.includes('episode'));
assert.ok(!integratedChangedFields.includes('totalEpisodes'));
assert.ok(!integratedChangedFields.includes('dubbing'));
assert.ok(!integratedChangedFields.includes('note'));
assert.ok(!integratedChangedFields.includes('rating'));
assert.ok(!integratedChangedFields.includes('favorite'));
assert.ok(!integratedChangedFields.includes('url'));
console.log('Integrated parser → metadata preview → personal-data preservation checks passed.');
 
// Capture-derived standard TV-series contract: Bazha (series page 93144).
// The original saved page had 3 seasons (12 + 12 + 10 selector entries),
// 34 schedule rows with explicit .exists-episode markers, and a mismatch
// between the active selector item (S1E1) and the schedule current row (S3E10).
// Account-specific watch-action controls and IDs are deliberately omitted.
const bazhaSeasonCounts = [{ season: 1, count: 12, year: 2022 }, { season: 2, count: 12, year: 2025 }, { season: 3, count: 10, year: 2026 }];
const bazhaTabs = bazhaSeasonCounts.map(item =>
  '<li class="b-simple_season__item' + (item.season === 1 ? ' active' : '') +
  '" data-tab_id="' + item.season + '">Сезон ' + item.season + '</li>'
).join('');
const bazhaSelectors = bazhaSeasonCounts.map(item =>
  '<ul id="simple-episodes-list-' + item.season + '">' +
  Array.from({ length: item.count }, (_, index) => {
    const episode = index + 1;
    const active = item.season === 1 && episode === 1;
    return '<li class="b-simple_episode__item' + (active ? ' active' : '') +
      '" data-cdn_quality="' + (active ? '480p' : 'null') +
      '" data-cdn_url="null" data-episode_id="' + episode +
      '" data-season_id="' + item.season + '">Серия ' + episode + '</li>';
  }).join('') + '</ul>'
).join('');
const bazhaSchedules = bazhaSeasonCounts.map(item =>
  '<table class="b-post__schedule_table"><tbody>' +
  Array.from({ length: item.count }, (_, index) => item.count - index).map(episode => {
    const current = item.season === 3 && episode === 10;
    return '<tr' + (current ? ' class="current-episode"' : '') + '>' +
      '<td class="td-1">' + item.season + ' сезон ' + episode + ' серия</td>' +
      '<td class="td-2"><b>Серия ' + episode + '</b><br><span>Episode ' + episode + '</span></td>' +
      '<td class="td-3"></td><td class="td-4">' + item.year + '</td>' +
      '<td class="td-5"><span class="exists-episode">✓</span></td></tr>';
  }).join('') + '</tbody></table>'
).join('');
const bazhaHtml = '<html><head><meta property="og:url" content="https://hdrezka-home.tv/series/comedy/93144-bazha-2022.html"></head><body><div class="b-post">' +
  '<div class="b-post__title"><h1>Бажа</h1></div>' +
  '<ul>' + bazhaTabs + '</ul>' + bazhaSelectors + bazhaSchedules + '</div>';
const bazha = parseHdrezkaMetadataHtml_(bazhaHtml);
assert.strictEqual(bazha.title, 'Бажа');
assert.strictEqual(bazha.url, 'https://hdrezka-home.tv/series/comedy/93144-bazha-2022.html');
assert.deepStrictEqual(toPlain(bazha.seasonNavigation.map(item => [item.seasonNumber, item.episodeCount])), [[1, 12], [2, 12], [3, 10]]);
assert.strictEqual(bazha.seasonNavigation[0].episodes[0].selected, true);
assert.strictEqual(bazha.seasonNavigation[0].episodes[0].quality, '480p');
assert.ok(bazha.seasonNavigation.every(season => season.episodes.every(item =>
  !Object.prototype.hasOwnProperty.call(item, 'available') &&
  !Object.prototype.hasOwnProperty.call(item, 'playable')
)));
assert.strictEqual(bazha.episodeSchedule.length, 34);
assert.ok(bazha.episodeSchedule.every(item => item.available === true));
assert.deepStrictEqual(toPlain(bazha.selectedEpisode), {
  seasonNumber: 3, episodeNumber: 10, title: 'Серия 10', originalTitle: 'Episode 10',
  releaseDate: '2026', available: true
});
assert.deepStrictEqual(toPlain(bazha.seasonNavigation.find(season => season.selected).episodes.filter(item => item.selected).map(item => [1, item.episodeNumber])), [[1, 1]]);
assert.deepStrictEqual(
  toPlain(bazha.episodeSchedule.filter(item => item.selected).map(item => [item.seasonNumber, item.episodeNumber])),
  [[3, 10]],
  'The active selector item (S1E1) is not the schedule current row (S3E10)'
);
for (const season of bazha.seasonNavigation) {
  for (const episode of season.episodes) {
    assert.ok(bazha.episodeSchedule.some(row =>
      row.seasonNumber === season.seasonNumber &&
      row.episodeNumber === episode.episodeNumber &&
      row.available === true
    ), 'Every selector entry in this capture has a matching explicitly marked schedule row');
  }
}
console.log('Capture-derived standard TV-series selector/schedule distinction checks passed.');



// Capture-derived standard TV-series contract: Klinika (series page 93131).
// The saved page has selector counts S1=9 and S2=10, plus 19 explicitly
// available schedule rows. The active selector and current schedule row are S2E10.
// Account-specific watch-action controls and IDs are deliberately omitted.
const klinikaSeasonCounts = [{ season: 1, count: 9 }, { season: 2, count: 10 }];
const klinikaTabs = klinikaSeasonCounts.map(item =>
  '<li class="b-simple_season__item' + (item.season === 2 ? ' active' : '') +
  '" data-tab_id="' + item.season + '">Сезон ' + item.season + '</li>'
).join('');
const klinikaSelectors = klinikaSeasonCounts.map(item =>
  '<ul id="simple-episodes-list-' + item.season + '">' +
  Array.from({ length: item.count }, (_, index) => {
    const episode = index + 1;
    const active = item.season === 2 && episode === 10;
    return '<li class="b-simple_episode__item' + (active ? ' active' : '') +
      '" data-cdn_quality="' + (active ? '480p' : 'null') +
      '" data-cdn_url="null" data-episode_id="' + episode +
      '" data-season_id="' + item.season + '">Серия ' + episode + '</li>';
  }).join('') + '</ul>'
).join('');
const klinikaSchedules = klinikaSeasonCounts.map(item => {
  const rows = Array.from({ length: item.count }, (_, index) => item.count - index).map(episode => {
    const current = item.season === 2 && episode === 10;
    // In the saved page, older S2 rows are already in the DOM but CSS-hidden
    // until the local "load more" control is clicked.
    const hidden = item.season === 2 && episode <= 5;
    return '<tr' + (current ? ' class="current-episode"' : '') +
      (hidden ? ' style="display: none;"' : '') + '>' +
      '<td class="td-1">' + item.season + ' сезон ' + episode + ' серия</td>' +
      '<td class="td-2"><b>Серия ' + episode + '</b><br><span>Episode ' + episode + '</span></td>' +
      '<td class="td-3"></td><td class="td-4">2026</td>' +
      '<td class="td-5"><span class="exists-episode">✓</span></td></tr>';
  }).join('');
  const loadMore = item.season === 2 ?
    '<tr><td class="load-more" colspan="5"><span>загрузить еще серии</span></td></tr>' : '';
  const table = '<table class="b-post__schedule_table"><tbody>' + rows + loadMore + '</tbody></table>';
  return item.season === 1 ?
    '<div class="b-post__schedule_block_hidden" style="display: none;">' + table + '</div>' :
    '<div class="b-post__schedule_block">' + table + '</div>';
}).join('');
const klinikaScheduleMore = '<div class="b-post__schedule_more"><div class="title">Показать полный график</div></div>';
const klinikaHtml = '<html><head><meta property="og:url" content="https://hdrezka-home.tv/series/comedy/93131-klinika-2026.html"></head><body><div class="b-post">' +
  '<div class="b-post__title"><h1>Клиника</h1></div>' +
  '<ul>' + klinikaTabs + '</ul>' + klinikaSelectors + klinikaScheduleMore + klinikaSchedules + '</div>';
const klinika = parseHdrezkaMetadataHtml_(klinikaHtml);
assert.strictEqual(klinika.title, 'Клиника');
assert.strictEqual(klinika.url, 'https://hdrezka-home.tv/series/comedy/93131-klinika-2026.html');
assert.deepStrictEqual(toPlain(klinika.seasonNavigation.map(item => [item.seasonNumber, item.episodeCount])), [[1, 9], [2, 10]]);
assert.strictEqual(klinika.seasonNavigation[1].selected, true);
assert.strictEqual(klinika.seasonNavigation[1].episodes[9].episodeNumber, 10);
assert.strictEqual(klinika.seasonNavigation[1].episodes[9].selected, true);
assert.strictEqual(klinika.seasonNavigation[1].episodes[9].quality, '480p');
assert.ok(klinika.seasonNavigation.every(season => season.episodes.every(item =>
  !Object.prototype.hasOwnProperty.call(item, 'available') &&
  !Object.prototype.hasOwnProperty.call(item, 'playable')
)));
assert.strictEqual(klinika.episodeSchedule.length, 19);
assert.ok(klinika.episodeSchedule.every(item => item.available === true));
assert.ok(!klinika.episodeSchedule.some(item => /load more|загрузить еще серии/i.test(item.positionLabel)),
  'The local visibility-toggle row is not an episode');
assert.strictEqual(klinika.episodeSchedule.filter(item => item.seasonNumber === 2).length, 10,
  'CSS-hidden S2 rows are still parsed from the saved DOM');
assert.strictEqual(klinika.episodeSchedule.filter(item => item.seasonNumber === 1).length, 9,
  'Rows in the collapsed full-schedule block are still parsed from the saved DOM');
assert.deepStrictEqual(toPlain(klinika.selectedEpisode), {
  seasonNumber: 2, episodeNumber: 10, title: 'Серия 10',
  originalTitle: 'Episode 10', releaseDate: '2026', available: true
});
assert.deepStrictEqual(
  toPlain(klinika.episodeSchedule.filter(item => item.selected).map(item => [item.seasonNumber, item.episodeNumber])),
  [[2, 10]]
);
for (const season of klinika.seasonNavigation) {
  for (const episode of season.episodes) {
    assert.ok(klinika.episodeSchedule.some(row =>
      row.seasonNumber === season.seasonNumber &&
      row.episodeNumber === episode.episodeNumber &&
      row.available === true
    ), 'Every selector entry in this capture has a matching explicitly marked schedule row');
  }
}
console.log('Capture-derived Klinika standard-series schedule/selector checks passed.');


// Capture-derived anime series contract: Doctor Stone TV-4 (HDRezka ID 76759).
// The saved page has one season with 37 selector entries and 37 schedule rows,
// all with explicit .exists-episode markers. The active selector is S4E24,
// while the schedule's current-episode row is S4E37. No account/watch-action
// identifiers, player payloads, cookies or session data are included.
const doctorStoneAnimeEpisodes = Array.from({ length: 37 }, (_, index) => index + 1);
const doctorStoneAnimeSelector =
  '<ul id="simple-episodes-list-4">' +
  doctorStoneAnimeEpisodes.map(episode => {
    const active = episode === 24;
    return '<li class="b-simple_episode__item' + (active ? ' active' : '') +
      '" data-cdn_url="null" data-cdn_quality="' + (active ? '480p' : 'null') +
      '" data-season_id="4" data-episode_id="' + episode +
      '">Серия ' + episode + '</li>';
  }).join('') + '</ul>';
const doctorStoneAnimeSchedule =
  '<table class="b-post__schedule_table"><tbody>' +
  doctorStoneAnimeEpisodes.slice().reverse().map(episode => {
    const current = episode === 37;
    const title = episode === 37 ? 'Те, кто пророчит славное будущее' : 'Серия ' + episode;
    const original = episode === 37 ? 'Ushers of an Exhilarating Future' : 'Episode ' + episode;
    const date = episode === 37 ? '26 июня 2026' : '2026';
    return '<tr' + (current ? ' class="current-episode"' : '') + '>' +
      '<td class="td-1">' + '4 сезон ' + episode + ' серия</td>' +
      '<td class="td-2"><b>' + title + '</b><br><span>' + original + '</span></td>' +
      '<td class="td-3"></td><td class="td-4">' + date + '</td>' +
      '<td class="td-5"><span class="exists-episode">✓</span></td></tr>';
  }).join('') + '</tbody></table>';
const doctorStoneAnimeHtml =
  '<html><head><meta itemprop="url" content="https://hdrezka-home.tv/animation/adventures/76759-doktor-stoun-nauchnoe-buduschee-tv-4-2025.html"></head>' +
  '<body><main class="b-post"><div class="b-post__title"><h1>Доктор Стоун: Научное будущее [ТВ-4]</h1></div>' +
  '<ul><li class="b-simple_season__item active" data-tab_id="4">Сезон 4</li></ul>' +
  doctorStoneAnimeSelector + doctorStoneAnimeSchedule + '</main></body></html>';
const doctorStoneAnime = parseHdrezkaMetadataHtml_(doctorStoneAnimeHtml);
assert.strictEqual(doctorStoneAnime.title, 'Доктор Стоун: Научное будущее [ТВ-4]');
assert.strictEqual(doctorStoneAnime.url, 'https://hdrezka-home.tv/animation/adventures/76759-doktor-stoun-nauchnoe-buduschee-tv-4-2025.html');
assert.deepStrictEqual(toPlain(doctorStoneAnime.seasonNavigation.map(season => [
  season.seasonNumber, season.selected, season.episodeCount
])), [[4, true, 37]]);
assert.strictEqual(doctorStoneAnime.seasonNavigation[0].episodes[23].episodeNumber, 24);
assert.strictEqual(doctorStoneAnime.seasonNavigation[0].episodes[23].selected, true);
assert.strictEqual(doctorStoneAnime.seasonNavigation[0].episodes[23].quality, '480p');
assert.ok(doctorStoneAnime.seasonNavigation[0].episodes.every(item =>
  !Object.prototype.hasOwnProperty.call(item, 'available') &&
  !Object.prototype.hasOwnProperty.call(item, 'playable')
));
assert.strictEqual(doctorStoneAnime.episodeSchedule.length, 37);
assert.ok(doctorStoneAnime.episodeSchedule.every(item => item.available === true));
assert.deepStrictEqual(toPlain(doctorStoneAnime.selectedEpisode), {
  seasonNumber: 4, episodeNumber: 37,
  title: 'Те, кто пророчит славное будущее',
  originalTitle: 'Ushers of an Exhilarating Future',
  releaseDate: '26 июня 2026', available: true
});
assert.deepStrictEqual(
  toPlain(doctorStoneAnime.episodeSchedule.filter(item => item.selected).map(item => [
    item.seasonNumber, item.episodeNumber
  ])),
  [[4, 37]]
);
assert.notStrictEqual(
  doctorStoneAnime.seasonNavigation[0].episodes.find(item => item.selected).episodeNumber,
  doctorStoneAnime.selectedEpisode.episodeNumber,
  'The active selector entry must remain distinct from the schedule current-episode row'
);
for (const episode of doctorStoneAnime.seasonNavigation[0].episodes) {
  assert.ok(doctorStoneAnime.episodeSchedule.some(row =>
    row.seasonNumber === 4 &&
    row.episodeNumber === episode.episodeNumber &&
    row.available === true
  ), 'Every anime selector entry in this capture has a matching explicitly marked schedule row');
}
assert.ok(doctorStoneAnime.episodeSchedule.every(item =>
  !Object.prototype.hasOwnProperty.call(item, 'id') &&
  !Object.prototype.hasOwnProperty.call(item, 'watched')
));
console.log('Capture-derived Doctor Stone anime schedule/selector checks passed.');

// Pure detector contract: public availability is compared only with explicit
// personal progress. These tests do not acquire pages or write user data.
const derivePublicProgressUpdate_ = context.__test.derivePublicProgressUpdate_;
const progressRecord = { source: APP.SOURCE, status: 'Смотрю', userProgress: { season: 2, episode: 5 } };
const detect = (rows, outcome = 'complete', record = progressRecord) =>
  derivePublicProgressUpdate_(record, { outcome, scheduleRows: rows });

assert.deepStrictEqual(toPlain(detect([
  { seasonNumber: 2, episodeNumber: 5, available: true },
  { seasonNumber: 2, episodeNumber: 6, available: true }
])), { state: 'update', kind: 'same-season', seasonNumber: 2, episodeNumber: 6 });
assert.deepStrictEqual(toPlain(detect([
  { seasonNumber: 3, episodeNumber: 1, available: true }
])), { state: 'update', kind: 'newer-season', seasonNumber: 3, episodeNumber: 1 });
assert.deepStrictEqual(toPlain(detect([
  { seasonNumber: 4, episodeNumber: 1, available: true }
])), { state: 'update', kind: 'newer-season', seasonNumber: 4, episodeNumber: 1 },
  'A higher season is a continuation even when season numbers are not consecutive');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 6 }
]).state, 'none', 'Selector-only/unknown rows must not signal availability');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 4, available: true },
  { seasonNumber: 1, episodeNumber: 99, available: true }
]).state, 'none', 'Older episodes and same-season episodes at/below progress do not trigger');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 6, available: true }
], 'partial').state, 'update', 'A positive exact row may signal an update from a partial observation');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 4 }
], 'partial').state, 'unknown', 'A partial observation cannot establish no updates');
assert.strictEqual(detect([], 'failed').state, 'unknown');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 4 }
], 'complete', { status: 'Смотрю' }).reason, 'no-explicit-progress');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 6, available: true }
], 'complete', { status: 'Просмотрено', userProgress: { season: 2, episode: 5 } }).state, 'none',
  'Same-season progress updates are suppressed for titles marked Просмотрено');
assert.strictEqual(detect([
  { seasonNumber: 3, episodeNumber: 1, available: true }
], 'complete', { status: 'Просмотрено', userProgress: { season: 2, episode: 5 } }).kind, 'newer-season',
  'A newer season remains a separate continuation signal for watched titles');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 6, available: true },
  { seasonNumber: 2, episodeNumber: 6, available: false }
]).state, 'unknown', 'Conflicting duplicate availability evidence must not produce a definitive result');
assert.strictEqual(detect([
  { seasonNumber: 2, episodeNumber: 6, available: true },
  { seasonNumber: 2, episodeNumber: 6, available: true }
]).state, 'update', 'Identical duplicate positive rows are safely deduplicated');
console.log('Pure public progress-update detector contract checks passed.');
