import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createLinkageMockDatasets,
  linkageCatalogSeed,
  mergeLinkageMockCatalog,
} from '../src/mocks/linkageMockData.js';
import { canViewDataset } from '../src/pages/admin/datasets/datasetAccess.js';
import { getMissionRegistrationDatasets } from '../src/pages/professor/missions/missionRegistration.js';

const users = [
  { username: 'admin01', name: '관리자', role: 'admin' },
  { username: 'professor01', name: '교수자 1', role: 'professor' },
  { username: 'professor02', name: '교수자 2', role: 'professor' },
];
const regions = ['신북읍', '동면', '동내면', '신동면', '남산면', '후평동', '석사동', '퇴계동'];
const files = new Map();
const toCsv = table => table.map(row => row.join(',')).join('\n');
const seeds = createLinkageMockDatasets(users, files, toCsv, regions);
const actor = { role: 'professor', account: 'professor01' };

test('linkage catalog supplies public and own records without exposing another professor records', () => {
  assert.equal(seeds.length, 7);
  const visible = seeds.filter(dataset => canViewDataset(dataset, actor));
  assert.equal(visible.length, 6);
  assert.equal(visible.filter(dataset => dataset.scope === 'public').length, 4);
  assert.equal(visible.filter(dataset => dataset.ownerAccount === actor.account).length, 2);
  assert.equal(visible.filter(dataset => !dataset.active).length, 1);
  assert.equal(getMissionRegistrationDatasets(seeds, actor, 'linkage').length, 5);
  assert.equal(getMissionRegistrationDatasets(seeds, actor, 'practice').length, 0);
});

test('every linkage version has a downloadable profiled CSV with unique common linkage keys', () => {
  assert.equal(files.size, 21);
  for (const dataset of seeds) {
    assert.equal(dataset.purpose, 'linkage');
    assert.equal(dataset.type, '합성');
    assert.match(dataset.description, /실제 통계가 아닙니다/);
    assert.equal(dataset.versions.length, 3);
    assert.equal(dataset.currentVersionId, dataset.versions[2].id);
    for (const version of dataset.versions) {
      assert.deepEqual(version.columns.slice(0, 2), ['지역', '기준연도']);
      assert.equal(version.rowCount, 40);
      assert.equal(version.columnCount, version.columns.length);
      assert.equal(version.profiles.length, version.columns.length);
      assert.equal(version.duplicateRows, 0);
      assert.equal(new Set(version.preview.map(row => JSON.stringify(row.slice(0, 2)))).size, 40);
      const file = files.get(version.fileAssetId);
      assert.equal(file.name, version.fileName);
      assert.equal(new TextEncoder().encode(file.content).length, version.fileSize);
      assert.equal(file.content.split('\n').length, 41);
    }
  }
});

test('existing browser data upgrades add missing seeds while preserving edits and unrelated data', () => {
  const edited = { ...structuredClone(seeds[0]), name: '사용자가 수정한 이름', active: false };
  const original = {
    version: 1,
    revision: 'old',
    data: {
      users,
      datasets: [{ id: 'original' }, edited],
      auxiliary: { reports: [{ id: 'report' }] },
    },
  };
  const snapshot = structuredClone(original);
  const upgraded = mergeLinkageMockCatalog(original, seeds);
  assert.deepEqual(original, snapshot);
  assert.equal(upgraded.data.datasets.length, 8);
  assert.equal(upgraded.data.datasets[1], edited);
  assert.equal(upgraded.data.auxiliary, original.data.auxiliary);
  assert.ok(upgraded.seededCatalogs.includes(linkageCatalogSeed));
  assert.equal(mergeLinkageMockCatalog(upgraded, seeds), upgraded);
});

test('deleted seeds stay deleted and a missing owner is not recreated during migration', () => {
  const migrated = mergeLinkageMockCatalog({ data: { users, datasets: [] } }, seeds);
  const deleted = { ...migrated, data: { ...migrated.data, datasets: [] } };
  assert.equal(mergeLinkageMockCatalog(deleted, seeds).data.datasets.length, 0);
  const missingOwner = mergeLinkageMockCatalog(
    { data: { users: users.slice(0, 1), datasets: [] } },
    seeds
  );
  assert.equal(missingOwner.data.datasets.length, 4);
  assert.equal(missingOwner.data.users.length, 1);
});
