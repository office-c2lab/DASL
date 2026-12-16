import test from 'node:test';
import assert from 'node:assert/strict';
import {
  removeDatasetPurposes,
  stripDatasetPurpose,
} from '../src/services/datasetCatalogMigration.js';
import { getDatasetListPath } from '../src/routes/datasetNavigation.js';

test('catalog migration removes purpose metadata while preserving file and mission references', () => {
  const source = {
    datasets: [
      {
        id: 'population',
        purpose: 'practice',
        ownerAccount: 'admin01',
        currentVersionId: 'file-1',
        versions: [{ id: 'file-1' }],
        missions: [{ id: 'mission-1', purpose: 'practice', versionId: 'file-1' }],
      },
    ],
    auxiliary: { missions: [{ id: 'mission-1', purpose: 'practice' }] },
    results: [{ datasetId: 'population', versionId: 'file-1' }],
  };
  const original = structuredClone(source);
  const migrated = removeDatasetPurposes(source);
  assert.deepEqual(migrated.datasets[0], {
    id: 'population',
    ownerAccount: 'admin01',
    currentVersionId: 'file-1',
    versions: [{ id: 'file-1' }],
    missions: [{ id: 'mission-1', versionId: 'file-1' }],
  });
  assert.deepEqual(migrated.auxiliary.missions, [{ id: 'mission-1' }]);
  assert.deepEqual(migrated.results, source.results);
  assert.deepEqual(source, original);
  assert.equal(removeDatasetPurposes(migrated), migrated);
});

test('new dataset normalization removes legacy purpose without requiring mission relations', () => {
  assert.deepEqual(stripDatasetPurpose({ id: 'dataset', purpose: 'practice' }), { id: 'dataset' });
});

test('dataset management uses a single path for each role', () => {
  assert.equal(getDatasetListPath('admin'), '/admin/datasets');
  assert.equal(getDatasetListPath('professor'), '/professor/missions/datasets');
});
