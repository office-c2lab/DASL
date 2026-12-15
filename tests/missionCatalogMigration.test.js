import test from 'node:test';
import assert from 'node:assert/strict';
import { removeMissionDraftVisibility } from '../src/services/missionCatalogMigration.js';
import {
  filterManagementMissions,
  missionVisibility,
} from '../src/pages/professor/missions/missionManagementData.js';
import { getMissionListNavigationState } from '../src/routes/professorMissionNavigation.js';

test('retired mission drafts become private without losing content or affecting student work', () => {
  const data = {
    professorMissions: [
      {
        id: 'unfinished',
        title: '작성한 미션',
        visibility: 'draft',
        datasetIds: ['dataset'],
        overview: { background: '작성한 내용' },
      },
      { id: 'public', title: '공개 미션', visibility: 'public' },
    ],
    professorMissionAssignments: [{ studentId: 'student', missionId: 'unfinished' }],
    studentPracticeSnapshots: { key: { work: { keep: true } } },
  };
  const before = structuredClone(data);
  const migrated = removeMissionDraftVisibility(data);
  assert.deepEqual(migrated.professorMissions[0], {
    ...data.professorMissions[0],
    visibility: 'private',
  });
  assert.strictEqual(migrated.professorMissions[1], data.professorMissions[1]);
  assert.strictEqual(migrated.professorMissionAssignments, data.professorMissionAssignments);
  assert.strictEqual(migrated.studentPracticeSnapshots, data.studentPracticeSnapshots);
  assert.deepEqual(data, before);
  assert.strictEqual(removeMissionDraftVisibility(migrated), migrated);
  assert.equal(
    filterManagementMissions(migrated.professorMissions, { scope: 'private', query: '' }).length,
    1
  );
  assert.deepEqual(Object.keys(missionVisibility), ['public', 'private']);
});

test('legacy list state follows retired draft missions into the private filter', () => {
  assert.deepEqual(
    getMissionListNavigationState({ missionListState: { scope: 'draft', query: '검색어' } }),
    { missionListState: { scope: 'private', query: '검색어' } }
  );
  const data = { datasets: [] };
  assert.strictEqual(removeMissionDraftVisibility(data), data);
});
