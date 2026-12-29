const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

let source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
source += '\n;globalThis.__test={validateEntries_,validateImportRecords_,mergeEntries_,parseLibraryText_,validateNoSourceEntryLoss_};';
const context = { Map, Set, Date, JSON, Object, String, Number, Array, Math };
vm.createContext(context);
vm.runInContext(source, context);
const { validateEntries_, validateImportRecords_, mergeEntries_, parseLibraryText_, validateNoSourceEntryLoss_ } = context.__test;

const current = [
  { id: 1, title: 'Manual title', source: 'Вручную', status: 'Смотрю' },
  { id: 22, rezkaId: '22', title: 'Old title', source: 'HDRezka', status: 'Просмотрено', note: 'my note', rating: 9, customField: 'keep', season: '1 сезон', episode: '3 серия', userProgress: { season: 1, episode: 2, updatedAt: '2026-12-01T10:00:00.000Z' } }
];
const imported = [{ id: 'rezka-22', rezkaId: '22', title: 'New title', source: 'HDRezka', season: '1 сезон', episode: '4 серия', totalEpisodes: '12', userProgress: { season: 1, episode: 4 } , status: 'На потом', note: 'parser note' }];
const merged = mergeEntries_(current, imported);
assert.strictEqual(merged.entries.length, 2);
assert.strictEqual(merged.entries[0].title, 'Manual title');
assert.strictEqual(merged.entries[1].title, 'New title');
assert.strictEqual(merged.entries[1].status, 'Просмотрено');
assert.strictEqual(merged.entries[1].note, 'my note');
assert.strictEqual(merged.entries[1].rating, 9);
assert.strictEqual(merged.entries[1].customField, 'keep');
assert.strictEqual(merged.entries[1].season, '1 сезон');
assert.strictEqual(merged.entries[1].episode, '4 серия');
assert.strictEqual(merged.entries[1].totalEpisodes, '12');
assert.deepStrictEqual(merged.entries[1].userProgress, { season: 1, episode: 2, updatedAt: '2026-12-01T10:00:00.000Z' }, 'User watch progress must survive source season/episode refresh');
assert.strictEqual(merged.entries[1].availableUpdate, undefined);
assert.strictEqual(merged.stats.updated, 1);

// A source update must not turn a personal watch status into an HDRezka update state.
const personalStatusMerge = mergeEntries_(
  [{ id: 33, rezkaId: '33', source: 'HDRezka', title: 'Watched title', status: 'Просмотрено', note: 'keep note' }],
  [{ id: '33', rezkaId: '33', source: 'HDRezka', title: 'Watched title', availableUpdate: 'Новая серия', status: 'Новые серии' }]
);
assert.strictEqual(personalStatusMerge.entries[0].status, 'Просмотрено');
assert.strictEqual(personalStatusMerge.entries[0].availableUpdate, 'Новая серия');
assert.strictEqual(personalStatusMerge.entries[0].note, 'keep note');

// New HTML-imported records receive a neutral personal status, while update text stays separate.
const newUpdateMerge = mergeEntries_([], [
  { id: '34', rezkaId: '34', source: 'HDRezka', title: 'Upcoming title', availableUpdate: 'Новая серия' }
]);
assert.strictEqual(newUpdateMerge.entries[0].status, 'На потом');
assert.strictEqual(newUpdateMerge.entries[0].availableUpdate, 'Новая серия');
assert.notStrictEqual(newUpdateMerge.entries[0].status, 'Новые серии');
assert.throws(
  () => validateNoSourceEntryLoss_(
    [{ id: 22, rezkaId: "22", source: "HDRezka", title: "Keep me" }],
    []
  ),
  /SOURCE_ENTRY_DELETE_BLOCKED/
);
assert.doesNotThrow(() => validateNoSourceEntryLoss_(
  [{ id: "manual-1", source: "Вручну", title: "Can delete" }],
  []
));
assert.doesNotThrow(() => validateNoSourceEntryLoss_(
  [{ id: 22, rezkaId: "22", source: "HDRezka", title: "Keep me" }],
  [{ id: 22, rezkaId: "22", source: "HDRezka", title: "Keep me" }]
));
assert.throws(() => validateImportRecords_([{ title: 'A', rezkaId: '1' }, { title: 'B', rezkaId: '1' }]), /Повторяющийся ID/);
assert.throws(() => validateEntries_([{ id: 1, title: 'A' }, { id: 1, title: 'B' }]), /Повторяется ID/);
assert.doesNotThrow(() => validateEntries_([{
  id: 'progress-valid', title: 'Progress valid',
  userProgress: { season: 1, episode: 3, updatedAt: '2026-12-01T10:00:00.000Z' }
}]));
assert.throws(() => validateEntries_([{
  id: 'progress-invalid', title: 'Progress invalid',
  userProgress: { season: 0, episode: 3, updatedAt: '2026-12-01T10:00:00.000Z' }
}]), /Некорректный личный прогресс/);
assert.throws(() => validateEntries_([{
  id: 'progress-invalid-shape', title: 'Progress invalid shape',
  userProgress: '1 сезон 3 серия'
}]), /Некорректный личный прогресс/);
const parsed = parseLibraryText_(JSON.stringify({ version: 1, updatedAt: '2026-01-01', customMeta: 'preserve', entries: [] }));
assert.strictEqual(parsed.version, 1);
assert.strictEqual(parsed.customMeta, 'preserve');
assert.strictEqual(parsed.schemaVersion, undefined);

const orderedCurrent = [
  { id: 1, title: 'First', source: 'HDRezka', rezkaId: '1', rezkaOrder: 20 },
  { id: 'manual-1', title: 'Manual middle', source: 'Вручную' },
  { id: 2, title: 'Second', source: 'HDRezka', rezkaId: '2', rezkaOrder: 10 }
];
const orderedMerge = mergeEntries_(orderedCurrent, [
  { id: '1', rezkaId: '1', title: 'First updated', source: 'HDRezka' },
  { id: '3', rezkaId: '3', title: 'New third', source: 'HDRezka', rezkaOrder: 1 }
]);
assert.deepStrictEqual(orderedMerge.entries.map(e => e.id), [1, 'manual-1', 2, '3']);
assert.strictEqual(orderedMerge.entries[0].title, 'First updated');
assert.strictEqual(orderedMerge.entries[1].title, 'Manual middle');

const actualPath = path.join(__dirname, '..', 'library.json');
if (fs.existsSync(actualPath)) {
  const actual = JSON.parse(fs.readFileSync(actualPath, 'utf8'));
  validateEntries_(actual.entries);
  const actualMerged = mergeEntries_(actual.entries, [
    { id: 'new-test-id', rezkaId: 'new-test-id', title: 'Test import', source: 'HDRezka' }
  ]);
  assert.strictEqual(actualMerged.entries.length, actual.entries.length + 1);
  assert.deepStrictEqual(actualMerged.entries.slice(0, actual.entries.length).map(e => e.id), actual.entries.map(e => e.id));
  assert.strictEqual(actualMerged.entries[0].source, 'Вручную');
  assert.strictEqual(actualMerged.stats.added, 1);
}

const diagnosticMerge = mergeEntries_([{
  id: 'legacy-slug-90587',
  rezkaId: '90587',
  title: 'Same title',
  kind: 'Serial',
  source: 'HDRezka',
  url: 'https://hdrezka-home.tv/series/comedy/90587-example.html',
  status: 'Смотрю',
  note: 'private note',
  rating: 9,
  userProgress: { season: 2, episode: 4, updatedAt: '2026-12-01T10:00:00.000Z' }
}], [{
  id: 244687538,
  rezkaId: '244687538',
  title: 'Same title',
  kind: 'Serial',
  source: 'HDRezka',
  url: 'https://hdrezka-home.tv/series/comedy/90587-example.html'
}]);
assert.strictEqual(diagnosticMerge.stats.added, 0);
assert.strictEqual(diagnosticMerge.stats.updated, 1);
assert.strictEqual(JSON.stringify(diagnosticMerge.changedFieldCounts), JSON.stringify({ rezkaId: 1 }));
assert.strictEqual(JSON.stringify(diagnosticMerge.matchMethodCounts), JSON.stringify({ rezkaId: 0, canonicalUrl: 1 }));
assert.strictEqual(diagnosticMerge.sampleFieldChanges.length, 1);
assert.strictEqual(JSON.stringify(diagnosticMerge.sampleFieldChanges[0].changedFields), JSON.stringify(['rezkaId']));
assert.strictEqual(diagnosticMerge.sampleFieldChanges[0].matchBy, 'canonicalUrl');
assert.deepStrictEqual(JSON.parse(JSON.stringify(diagnosticMerge.sampleFieldChanges[0].fieldValues)), {
  rezkaId: { oldValue: '90587', newValue: '244687538' }
});
assert.strictEqual(diagnosticMerge.sampleFieldChanges[0].fieldValues.note, undefined);
assert.strictEqual(diagnosticMerge.sampleFieldChanges[0].fieldValues.userProgress, undefined);

assert.strictEqual(diagnosticMerge.entries[0].id, 'legacy-slug-90587');
assert.strictEqual(diagnosticMerge.entries[0].status, 'Смотрю');
assert.strictEqual(diagnosticMerge.entries[0].note, 'private note');
assert.strictEqual(diagnosticMerge.entries[0].rating, 9);
assert.deepStrictEqual(diagnosticMerge.entries[0].userProgress, {
  season: 2, episode: 4, updatedAt: '2026-12-01T10:00:00.000Z'
});
assert.strictEqual(diagnosticMerge.changedFieldCounts.status, undefined);
assert.strictEqual(diagnosticMerge.changedFieldCounts.note, undefined);
assert.strictEqual(diagnosticMerge.changedFieldCounts.rating, undefined);
assert.strictEqual(diagnosticMerge.changedFieldCounts.userProgress, undefined);

console.log('Merge contract checks passed.');
