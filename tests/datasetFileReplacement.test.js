import test from 'node:test';
import assert from 'node:assert/strict';
import { replaceDatasetFile } from '../src/pages/admin/datasets/datasetFileReplacement.js';

const dataset = {
  id: 'dataset',
  name: '데이터셋',
  ownerRole: 'professor',
  ownerAccount: 'professor01',
  active: true,
  currentVersionId: 'old',
  fileSize: 30,
  rowCount: 1,
  columnCount: 1,
  versions: [
    {
      id: 'old',
      number: 1,
      fileAssetId: 'old-file',
      columns: ['이전 컬럼'],
      preview: [['이전 값']],
    },
  ],
  missions: [{ id: 'mission', versionNumber: '1.0' }],
};
const fileData = {
  fileAssetId: 'new-file',
  fileName: 'replacement.csv',
  fileSize: 100,
  fileFormat: 'CSV',
  rowCount: 2,
  columnCount: 2,
  columns: ['지역', '인구'],
  preview: [
    ['A', '10'],
    ['B', '20'],
  ],
  profiles: [{ name: '지역' }, { name: '인구' }],
};
const options = {
  actor: 'professor01',
  expectedCurrentVersionId: 'old',
  id: 'new',
  createdAt: 'now',
};

test('file replacement updates the active file, dimensions, preview and profiles together', () => {
  const before = structuredClone(dataset);
  const updated = replaceDatasetFile(dataset, fileData, options);
  assert.deepEqual(dataset, before);
  assert.equal(updated.currentVersionId, 'new');
  assert.equal(updated.fileSize, 100);
  assert.equal(updated.rowCount, 2);
  assert.equal(updated.columnCount, 2);
  const current = updated.versions.find(item => item.id === updated.currentVersionId);
  assert.equal(current.fileAssetId, 'new-file');
  assert.equal(current.fileName, 'replacement.csv');
  assert.deepEqual(current.preview, fileData.preview);
  assert.deepEqual(current.profiles, fileData.profiles);
  assert.equal(updated.ownerAccount, dataset.ownerAccount);
  assert.deepEqual(updated.missions, dataset.missions);
  assert.deepEqual(updated.versions[0], dataset.versions[0]);
  assert.notEqual(current.preview, fileData.preview);
});

test('saving without a new file preserves the original file and rejects stale or invalid replacements', () => {
  assert.strictEqual(replaceDatasetFile(dataset, null), dataset);
  assert.throws(
    () => replaceDatasetFile(dataset, fileData, { ...options, expectedCurrentVersionId: 'older' }),
    /변경/
  );
  for (const patch of [
    { fileAssetId: '' },
    { fileName: '' },
    { columns: [] },
    { rowCount: -1 },
    { columnCount: 3 },
    { preview: null },
    { profiles: null },
  ])
    assert.throws(() => replaceDatasetFile(dataset, { ...fileData, ...patch }, options), /검증/);
});
