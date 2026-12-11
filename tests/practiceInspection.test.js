import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPracticeInspection,
  getInspectionSource,
} from '../src/pages/professor/students/progress/practiceInspection.js';

const actor = { role: 'professor', account: 'professor01' };
const key = JSON.stringify(['student', 'mission']);
const datasetKey = JSON.stringify(['student', 'mission', 'data']);
function fixture() {
  const data = {
    users: [
      { id: 'prof', username: actor.account, role: 'professor', status: 'active' },
      { id: 'student', role: 'student', name: '학생', username: 'student01' },
      { id: 'other-student', role: 'student' },
    ],
    professorMissions: [{ id: 'mission', title: '미션', ownerAccount: actor.account }],
    professorMissionAssignments: [
      { professorId: 'prof', studentId: 'student', missionId: 'mission' },
    ],
    datasets: [
      {
        id: 'data',
        name: '작업 데이터',
        currentVersionId: 'v2',
        versions: [
          { id: 'v1', fileAssetId: 'old-file', columns: ['값'] },
          { id: 'v2', fileAssetId: 'new-file', columns: ['값'] },
        ],
      },
    ],
  };
  const work = {
    missionState: {
      datasetSelections: { student: { mission: 'data' } },
      profilingRuns: {
        [datasetKey]: { id: 'own-profile' },
        [JSON.stringify(['other-student', 'mission', 'private'])]: { id: 'foreign-profile' },
      },
      preprocessingSessions: { [datasetKey]: { sourceId: 'saved-source', operations: [] } },
      linkageRuns: {
        [key]: [{ id: 'own-linkage' }],
        [JSON.stringify(['other-student', 'mission'])]: [{ id: 'foreign-linkage' }],
      },
    },
    analysisState: { runs: { [key]: [{ id: 'own-analysis' }] } },
    dashboardState: { saved: { [key]: { dashboard: { title: '저장된 대시보드' } } } },
    submissionState: {
      submissions: { [key]: [{ id: 'submission', report: { interpretation: '제출된 해석' } }] },
      edits: { [key]: { report: { interpretation: '수정 중인 해석' } } },
    },
  };
  return { data, work };
}

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

test('inspection reads the selected student’s saved artifacts and keeps drafts separate without changing data', () => {
  const { data, work } = fixture();
  freeze(data);
  freeze(work);
  const snapshot = JSON.stringify({ data, work });
  const view = getPracticeInspection(data, actor, 'student', 'mission', work);
  assert.equal(view.datasets.length, 1);
  assert.equal(view.datasets[0].profiling.id, 'own-profile');
  assert.equal(view.linkageRuns[0].id, 'own-linkage');
  assert.equal(view.analysisRuns[0].id, 'own-analysis');
  assert.equal(view.savedDashboard.dashboard.title, '저장된 대시보드');
  assert.equal(view.submissions[0].report.interpretation, '제출된 해석');
  assert.equal(view.reportDraft.report.interpretation, '수정 중인 해석');
  assert.equal(JSON.stringify({ data, work }), snapshot);
});

test('direct URLs require an active assigning professor before reading any student work', () => {
  const { data } = fixture();
  const work = {
    get missionState() {
      throw new Error('must not read');
    },
  };
  assert.equal(getPracticeInspection(data, actor, 'other-student', 'mission', work), null);
  assert.equal(
    getPracticeInspection(
      data,
      { role: 'student', account: actor.account },
      'student',
      'mission',
      work
    ),
    null
  );
  assert.equal(
    getPracticeInspection(
      data,
      { role: 'professor', account: 'other' },
      'student',
      'mission',
      work
    ),
    null
  );
  data.users[0].status = 'inactive';
  assert.equal(getPracticeInspection(data, actor, 'student', 'mission', work), null);
});

test('removed datasets retain saved results and missing work is empty rather than copied from another student', () => {
  const { data, work } = fixture();
  data.datasets = [];
  const view = getPracticeInspection(data, actor, 'student', 'mission', work);
  assert.equal(view.datasets[0].dataset, undefined);
  assert.equal(view.datasets[0].profiling.id, 'own-profile');
  assert.deepEqual(getPracticeInspection(data, actor, 'student', 'mission').analysisRuns, []);
});

test('preprocessing inspection uses the original version and refuses changed files or columns', () => {
  const { data } = fixture();
  const dataset = data.datasets[0];
  const session = { sourceId: JSON.stringify(['v1', 'old-file', ['값']]) };
  assert.equal(getInspectionSource(dataset, session).currentVersionId, 'v1');
  assert.equal(dataset.currentVersionId, 'v2');
  assert.equal(
    getInspectionSource(dataset, { sourceId: JSON.stringify(['v1', 'wrong-file', ['값']]) }),
    null
  );
  assert.equal(
    getInspectionSource(dataset, { sourceId: JSON.stringify(['v1', 'old-file', ['다른 값']]) }),
    null
  );
  assert.equal(getInspectionSource(dataset, { sourceId: 'invalid' }), null);
  assert.equal(getInspectionSource(dataset, null, { versionId: 'missing' }), null);
});
