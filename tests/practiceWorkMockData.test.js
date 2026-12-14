import test from 'node:test';
import assert from 'node:assert/strict';
import { mergePracticeWorkMocks, practiceWorkSeed } from '../src/mocks/practiceWorkMockData.js';
import {
  getPracticeInspection,
  getInspectionSource,
} from '../src/pages/professor/students/progress/practiceInspection.js';
import { getMissionPracticeState } from '../src/pages/student/missions/shared/missionProgress.js';
import { getMissionDatasets } from '../src/pages/student/missions/dataset/studentMissionDatasetData.js';
import { getSubmissionError } from '../src/pages/student/missions/submission/missionSubmission.js';
import { getDatasetMissionProgress } from '../src/pages/student/missions/dataset/datasetMissionProgress.js';

const missionId = 'chuncheon-population';
const professor = {
  id: 'prof',
  username: 'professor01',
  name: '담당 교수',
  role: 'professor',
  status: 'active',
};
const actor = { role: 'professor', account: professor.username };
function fixture() {
  const columns = ['지역', '기준연도', '총인구', '비고'];
  const rows = Array.from({ length: 20 }, (_, index) => [
    index % 2 ? '신북읍' : '동면',
    2022 + (index % 5),
    100 + index,
    '',
  ]);
  const table = [columns, ...rows];
  const files = new Map([['seed-file', { content: table.map(row => row.join(',')).join('\n') }]]);
  const examples = [
    { status: 'notStarted', completedSteps: 0 },
    { status: 'inProgress', completedSteps: 2 },
    { status: 'inProgress', completedSteps: 3 },
    { status: 'inProgress', completedSteps: 4 },
    { status: 'submitted', completedSteps: 7 },
    { status: 'reviewed', completedSteps: 7 },
  ];
  const users = [
    professor,
    ...examples.map((_, index) => ({
      id: `s${index}`,
      username: `student${index}`,
      name: `학생${index}`,
      role: 'student',
      status: 'active',
    })),
  ];
  const data = {
    users,
    datasets: [
      {
        id: 'population',
        name: '인구 자료',
        active: true,
        currentVersionId: 'v1',
        versions: [
          { id: 'v1', version: '1.0', fileAssetId: 'seed-file', columns, rowCount: rows.length },
        ],
      },
    ],
    professorMissionAssignments: examples.map((practiceProgress, index) => ({
      id: `a${index}`,
      professorId: professor.id,
      studentId: `s${index}`,
      missionId,
      practiceProgress,
    })),
  };
  return { data, files };
}

test('dataset cards report each of the six stages from that dataset work, including saved dashboards and submissions', () => {
  const { data, files } = fixture();
  for (let completedSteps = 0; completedSteps <= 6; completedSteps++) {
    const studentId = `progress-${completedSteps}`;
    data.users.push({ id: studentId, role: 'student', username: studentId, status: 'active' });
    data.professorMissionAssignments.push({
      id: studentId,
      professorId: professor.id,
      studentId,
      missionId,
      practiceProgress: {
        status: completedSteps === 6 ? 'submitted' : 'inProgress',
        completedSteps,
      },
    });
  }
  const saved = mergePracticeWorkMocks({ data }, files).data;
  const dataset = data.datasets[0];
  for (let completedSteps = 0; completedSteps <= 6; completedSteps++) {
    const studentId = `progress-${completedSteps}`;
    const work = saved.studentPracticeSnapshots[JSON.stringify([studentId, missionId])]?.work;
    const progress = getDatasetMissionProgress(dataset, studentId, missionId, work);
    assert.equal(progress.completedSteps, completedSteps);
    assert.equal(progress.totalSteps, 6);
    assert.equal(Boolean(progress.lastCompletedStep), completedSteps > 0);
    assert.equal(Boolean(progress.nextStep), completedSteps < 6);
    assert.equal(
      getDatasetMissionProgress({ ...dataset, id: 'other-dataset' }, studentId, missionId, work)
        .completedSteps,
      0
    );
    assert.equal(
      getDatasetMissionProgress(dataset, 'other-student', missionId, work).completedSteps,
      0
    );
    assert.equal(
      getDatasetMissionProgress(dataset, studentId, 'other-mission', work).completedSteps,
      0
    );
  }
});

test('dataset card progress excludes drafts, stale versions, other dataset results and preprocessing being edited', () => {
  const { data, files } = fixture();
  const saved = mergePracticeWorkMocks({ data }, files).data;
  const studentId = 's4';
  const key = JSON.stringify([studentId, missionId]);
  const work = structuredClone(saved.studentPracticeSnapshots[key].work);
  const dataset = data.datasets[0];
  const count = () => getDatasetMissionProgress(dataset, studentId, missionId, work).completedSteps;
  assert.equal(count(), 6);
  work.submissionState = {};
  assert.equal(count(), 5);
  work.dashboardState.saved = {};
  assert.equal(count(), 4);
  work.analysisState.completions = {};
  work.analysisState.runs[key].forEach(run => {
    delete run.completedAt;
  });
  assert.equal(count(), 3);
  work.analysisState.runs[key].forEach(run => {
    run.completedAt = 'now';
    run.sourceSnapshot.datasetId = 'other';
  });
  assert.equal(count(), 3);
  const datasetKey = JSON.stringify([studentId, missionId, dataset.id]);
  work.missionState.preprocessingSessions[datasetKey].editing = true;
  assert.equal(count(), 2);
  assert.equal(
    getDatasetMissionProgress({ ...dataset, currentVersionId: 'v2' }, studentId, missionId, work)
      .completedSteps,
    0
  );
});

test('ongoing examples contain real profiling, governance, preprocessing and analysis results', () => {
  const { data, files } = fixture();
  const before = JSON.stringify(data);
  const seeded = mergePracticeWorkMocks({ data }, files).data;
  for (const studentId of ['s1', 's2', 's3']) {
    const view = getPracticeInspection(seeded, actor, studentId, missionId);
    assert.ok(view.datasets[0].profiling.profiles.length);
    assert.ok(view.datasets[0].qualityIssues[0].notes);
    assert.ok(Object.keys(view.datasets[0].governance).length);
    assert.ok(view.datasets[0].preprocessing.operations.length);
    assert.ok(getInspectionSource(view.datasets[0].dataset, view.datasets[0].preprocessing));
    const snapshot = seeded.studentPracticeSnapshots[JSON.stringify([studentId, missionId])];
    const work = snapshot.work;
    const live = getMissionPracticeState(
      { id: missionId, status: 'notStarted' },
      studentId,
      getMissionDatasets(missionId, seeded.datasets, studentId, work.missionState.studentDatasets),
      work.missionState,
      work.analysisState,
      work.submissionState
    );
    assert.equal(live.completedSteps, snapshot.progress.completedSteps);
  }
  const linked = getPracticeInspection(seeded, actor, 's3', missionId);
  assert.equal(linked.linkageRuns, undefined);
  assert.ok(linked.analysisRuns[0].result.rows.length);
  assert.ok(linked.analysisCompletion);
  assert.equal(seeded.studentPracticeSnapshots[JSON.stringify(['s0', missionId])], undefined);
  assert.equal(JSON.stringify(data), before);
});

test('submitted and reviewed examples include valid dashboards, reports, and review feedback', () => {
  const { data, files } = fixture();
  const seeded = mergePracticeWorkMocks({ data }, files).data;
  for (const studentId of ['s4', 's5']) {
    const view = getPracticeInspection(seeded, actor, studentId, missionId);
    assert.equal(view.row.percent, 100);
    assert.ok(view.savedDashboard.dashboard.widgets.some(widget => widget.type === 'bar'));
    assert.ok(view.savedDashboard.dashboard.widgets.some(widget => widget.type === 'table'));
    assert.equal(
      getSubmissionError(view.submissions[0].report, view.submissions[0].savedDashboard),
      ''
    );
  }
  assert.ok(getPracticeInspection(seeded, actor, 's5', missionId).row.feedback);
});

test('migration preserves published student work and runs once without reseeding removed records', () => {
  const { data, files } = fixture();
  const key = JSON.stringify(['s1', missionId]);
  const actual = { work: { submissionState: { drafts: { keep: '실제 저장 내용' } } } };
  data.studentPracticeSnapshots = { [key]: actual };
  const seeded = mergePracticeWorkMocks({ data }, files);
  assert.strictEqual(seeded.data.studentPracticeSnapshots[key], actual);
  assert.ok(seeded.seededCatalogs.includes(practiceWorkSeed));
  delete seeded.data.studentPracticeSnapshots[JSON.stringify(['s3', missionId])];
  assert.strictEqual(mergePracticeWorkMocks(seeded, files), seeded);
});

test('unavailable or customized source versions do not break the saved domain', () => {
  const { data } = fixture();
  const result = mergePracticeWorkMocks({ data }, new Map());
  assert.deepEqual(result.data.studentPracticeSnapshots, {});
  assert.strictEqual(result.data.users, data.users);
});
