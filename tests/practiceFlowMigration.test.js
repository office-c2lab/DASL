import test from 'node:test';
import assert from 'node:assert/strict';
import {
  removeLinkageDomainData,
  removeRetiredPracticeState,
} from '../src/services/practiceFlowMigration.js';

test('existing domains remove linkage datasets and assignments and convert progress to six stages once', () => {
  const key = JSON.stringify(['student', 'mission']);
  const original = {
    datasets: [
      { id: 'practice', purpose: 'practice' },
      { id: 'retired', purpose: 'linkage' },
    ],
    professorMissions: [
      {
        id: 'mission',
        datasetIds: ['practice'],
        linkageDatasetIds: ['retired'],
        providedLinkageReferences: [{ id: 'reference' }],
        totalSteps: 7,
      },
    ],
    professorMissionAssignments: [
      { id: 'ongoing', practiceProgress: { status: 'inProgress', completedSteps: 4 } },
      { id: 'done', practiceProgress: { status: 'reviewed', completedSteps: 7 } },
    ],
    studentPracticeSnapshots: {
      [key]: {
        step: 'linkageSettings',
        progress: { status: 'inProgress', completedSteps: 4 },
        work: {
          missionState: {
            linkageRuns: { [key]: [] },
            datasetSelections: { student: { mission: 'practice' } },
          },
        },
      },
    },
    auxiliary: {
      missions: [
        { id: 'mission', datasetId: 'practice' },
        { id: 'removed-mission', datasetId: 'retired' },
      ],
      results: [
        { id: 'keep', missionId: 'mission' },
        { id: 'drop', missionId: 'removed-mission' },
      ],
      feedback: [{ resultId: 'keep', content: '유지할 의견' }, { resultId: 'drop' }],
      reports: [{ resultId: 'keep' }, { resultId: 'drop' }],
    },
    practiceReviews: { [key]: { content: '저장한 의견' } },
  };
  const before = structuredClone(original);
  const saved = removeLinkageDomainData(original);
  assert.deepEqual(original, before);
  assert.deepEqual(
    saved.datasets.map(item => item.id),
    ['practice']
  );
  assert.equal(saved.professorMissions[0].totalSteps, 6);
  assert.equal(saved.professorMissions[0].linkageDatasetIds, undefined);
  assert.equal(saved.professorMissions[0].providedLinkageReferences, undefined);
  assert.deepEqual(
    saved.professorMissionAssignments.map(item => item.practiceProgress.completedSteps),
    [3, 6]
  );
  assert.equal(saved.studentPracticeSnapshots[key].step, 'analysis');
  assert.equal(saved.studentPracticeSnapshots[key].work.missionState.linkageRuns, undefined);
  assert.equal(
    saved.studentPracticeSnapshots[key].work.missionState.datasetSelections.student.mission,
    'practice'
  );
  assert.deepEqual(
    saved.auxiliary.results.map(item => item.id),
    ['keep']
  );
  assert.deepEqual(saved.auxiliary.feedback, [{ resultId: 'keep', content: '유지할 의견' }]);
  assert.equal(saved.practiceReviews, original.practiceReviews);
  assert.strictEqual(removeLinkageDomainData(saved), saved);
});

test('retired session data and generated dataset selections are removed without losing practice work', () => {
  const state = {
    studentDatasets: { student: { generated: {} } },
    linkageSelections: {},
    linkageRuns: {},
    linkageWorkspaces: {},
    datasetSelections: { student: { practice: 'population', retired: 'student-linkage:old' } },
    preprocessingSessions: {
      normal: { completed: true },
      '["student","mission","student-linkage:old"]': {},
    },
  };
  const migrated = removeRetiredPracticeState(state);
  assert.equal(migrated.studentDatasets, undefined);
  assert.equal(migrated.linkageWorkspaces, undefined);
  assert.equal(migrated.datasetSelections.student.practice, 'population');
  assert.equal(migrated.datasetSelections.student.retired, null);
  assert.deepEqual(migrated.preprocessingSessions, { normal: { completed: true } });
});
