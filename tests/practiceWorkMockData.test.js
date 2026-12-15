import { getSavedPracticeFeedback } from '../src/pages/professor/students/progress/practiceFeedback.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergePracticeWorkMocks,
  practiceWorkSeed,
  mergeInProgressPracticeMocks,
  inProgressExamplesSeed,
  mergeSubmissionStateMocks,
  submissionExamplesSeed,
  submissionStateExamples,
  mergeSubmissionArtifactMocks,
  submissionArtifactsSeed,
} from '../src/mocks/practiceWorkMockData.js';
import {
  getPracticeInspection,
  getInspectionSource,
} from '../src/pages/professor/students/progress/practiceInspection.js';
import { getMissionPracticeState } from '../src/pages/student/missions/shared/missionProgress.js';
import { getMissionDatasets } from '../src/pages/student/missions/dataset/studentMissionDatasetData.js';
import {
  getSubmissionReviewState,
  getSubmissionError,
  getSubmissionEntryAccess,
} from '../src/pages/student/missions/submission/missionSubmission.js';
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

test('submission state mocks provide draft, pending and reviewed examples for the preview student', () => {
  const { data, files } = fixture();
  const studentId = 'user-student07';
  data.users.push({ id: studentId, role: 'student', status: 'active', username: 'student07' });
  data.professorMissions = submissionStateExamples.map(example => ({
    id: example.missionId,
    title: example.missionId,
    ownerAccount: professor.username,
    visibility: 'public',
    datasetIds: ['population'],
  }));
  const original = structuredClone(data);
  const seeded = mergeSubmissionStateMocks({ data }, files);
  assert.ok(seeded.seededCatalogs.includes(submissionExamplesSeed));
  for (const [index, example] of submissionStateExamples.entries()) {
    const key = JSON.stringify([studentId, example.missionId]);
    const snapshot = seeded.data.studentPracticeSnapshots[key];
    assert.ok(snapshot);
    assert.equal(snapshot.source, submissionExamplesSeed);
    assert.equal(
      snapshot.work.missionState.datasetSelections[studentId][example.missionId],
      'population'
    );
    assert.ok(snapshot.work.dashboardState.saved[key]);
    const savedDashboard = snapshot.work.dashboardState.saved[key];
    assert.equal(
      getSubmissionEntryAccess({
        savedDashboard,
        completedRun: { id: savedDashboard.completedRunId },
      }).allowed,
      true
    );
    const submission = snapshot.work.submissionState.submissions?.[key]?.[0];
    const feedback = getSavedPracticeFeedback(
      seeded.data,
      studentId,
      example.missionId,
      submission?.submittedAt
    );
    assert.equal(
      getSubmissionReviewState(submission, feedback).id,
      ['unsubmitted', 'pending', 'reviewed'][index]
    );
    const report = submission?.report ?? snapshot.work.submissionState.drafts[key];
    assert.equal(report.datasetId, 'population');
    assert.equal(getSubmissionError(report, snapshot.work.dashboardState.saved[key]), '');
    if (feedback) {
      assert.ok(feedback.content);
      assert.equal(feedback.professorAccount, professor.username);
      const persisted = {
        ...seeded.data,
        studentPracticeSnapshots: {
          ...seeded.data.studentPracticeSnapshots,
          [key]: { ...snapshot, review: undefined, source: undefined },
        },
      };
      assert.deepEqual(
        getSavedPracticeFeedback(persisted, studentId, example.missionId, submission.submittedAt),
        feedback
      );
      assert.ok(feedback.reviewedAt > submission.submittedAt);
      assert.equal(
        getSavedPracticeFeedback(seeded.data, studentId, example.missionId, 'another-submission'),
        null
      );
    }
  }
  assert.deepEqual(data, original);
  assert.equal(mergeSubmissionStateMocks(seeded, files), seeded);
});

test('submission state mocks preserve actual student work and saved professor reviews', () => {
  const { data, files } = fixture();
  const studentId = 'user-student07';
  data.users.push({ id: studentId, role: 'student', status: 'active', username: 'student07' });
  data.professorMissions = submissionStateExamples.map(example => ({
    id: example.missionId,
    title: example.missionId,
    ownerAccount: professor.username,
    visibility: 'public',
    datasetIds: ['population'],
  }));
  const key = JSON.stringify([studentId, submissionStateExamples[0].missionId]);
  const savedWork = {
    savedAt: '2026-12-14T13:00:00Z',
    work: { submissionState: { drafts: { [key]: { interpretation: '직접 작성한 내용' } } } },
  };
  data.studentPracticeSnapshots = { [key]: savedWork };
  const reviewedKey = JSON.stringify([studentId, submissionStateExamples[1].missionId]);
  data.practiceReviews = { [reviewedKey]: { content: '등록된 검토 의견' } };
  const seeded = mergeSubmissionStateMocks({ data }, files);
  assert.equal(seeded.data.studentPracticeSnapshots[key], savedWork);
  assert.equal(seeded.data.studentPracticeSnapshots[reviewedKey], undefined);
  assert.deepEqual(seeded.data.practiceReviews[reviewedKey], data.practiceReviews[reviewedKey]);
});

test('Kim Minjun mock reset overwrites the three requested missions once and replaces old feedback', () => {
  const { data, files } = fixture();
  const studentId = 'user-student01';
  data.users.push({
    id: studentId,
    name: '김민준',
    username: 'student01',
    role: 'student',
    status: 'active',
  });
  data.professorMissions = submissionStateExamples.map(example => ({
    id: example.missionId,
    title: example.missionId,
    ownerAccount: professor.username,
    visibility: 'public',
    datasetIds: ['population'],
  }));
  data.studentPracticeSnapshots = {};
  data.practiceReviews = {};
  data.practiceReviewDrafts = {};
  for (const example of submissionStateExamples) {
    const key = JSON.stringify([studentId, example.missionId]);
    data.studentPracticeSnapshots[key] = {
      work: { submissionState: { submissions: { [key]: [{ id: 'previous' }] } } },
    };
    data.practiceReviews[key] = { content: 'old review' };
    data.practiceReviewDrafts[key] = { content: 'old draft' };
  }
  const unrelatedKey = JSON.stringify([studentId, 'unrelated']);
  const unrelated = { work: { submissionState: { drafts: { [unrelatedKey]: 'keep' } } } };
  data.studentPracticeSnapshots[unrelatedKey] = unrelated;
  const original = structuredClone(data);
  const seeded = mergeSubmissionStateMocks(
    { data, seededCatalogs: ['submission-state-examples-v1'] },
    files
  );
  for (const [index, example] of submissionStateExamples.entries()) {
    const key = JSON.stringify([studentId, example.missionId]);
    const snapshot = seeded.data.studentPracticeSnapshots[key];
    assert.equal(snapshot.source, submissionExamplesSeed);
    assert.equal(seeded.data.practiceWorkResets[key], submissionExamplesSeed);
    assert.equal(seeded.data.practiceReviewDrafts[key], undefined);
    const submission = snapshot.work.submissionState.submissions?.[key]?.[0];
    const feedback = getSavedPracticeFeedback(
      seeded.data,
      studentId,
      example.missionId,
      submission?.submittedAt
    );
    assert.equal(
      getSubmissionReviewState(submission, feedback).id,
      ['unsubmitted', 'pending', 'reviewed'][index]
    );
    if (index < 2) assert.equal(seeded.data.practiceReviews[key], undefined);
    else assert.notEqual(feedback.content, 'old review');
  }
  assert.equal(seeded.data.studentPracticeSnapshots[unrelatedKey], unrelated);
  assert.deepEqual(data, original);
  assert.equal(mergeSubmissionStateMocks(seeded, files), seeded);
});

test('legacy mock submissions gain frozen artifact records without changing their report or submission date', () => {
  const { data, files } = fixture();
  const envelope = mergePracticeWorkMocks({ data }, files);
  const key = JSON.stringify(['s4', missionId]);
  const submission =
    envelope.data.studentPracticeSnapshots[key].work.submissionState.submissions[key][0];
  delete submission.artifacts;
  const originalReport = structuredClone(submission.report);
  const submittedAt = submission.submittedAt;
  const upgraded = mergeSubmissionArtifactMocks(envelope, files);
  const frozen =
    upgraded.data.studentPracticeSnapshots[key].work.submissionState.submissions[key][0];
  assert.equal(frozen.submittedAt, submittedAt);
  assert.deepEqual(frozen.report, originalReport);
  assert.equal(frozen.artifacts.schemaVersion, 2);
  assert.ok(frozen.artifacts.preprocessing.history.length);
  assert.equal(frozen.artifacts.dataset.id, 'population');
  assert.equal(submission.artifacts, undefined);
  assert.ok(upgraded.seededCatalogs.includes(submissionArtifactsSeed));
  assert.equal(mergeSubmissionArtifactMocks(upgraded, files), upgraded);
});

function inProgressFixture() {
  const source = fixture();
  for (const [studentId, assignedMission] of [
    ['user-student02', 'chuncheon-population'],
    ['user-student05', 'regional-living-linkage'],
  ]) {
    source.data.users.push({
      id: studentId,
      username: studentId,
      name: studentId,
      role: 'student',
      status: 'active',
    });
    source.data.professorMissionAssignments.push({
      id: `assignment:${professor.id}:${studentId}:${assignedMission}`,
      professorId: professor.id,
      studentId,
      missionId: assignedMission,
      assignedAt: '2026-12-01T00:00:00Z',
      practiceProgress: { status: 'notStarted', completedSteps: 0 },
    });
  }
  return source;
}

test('in-progress examples include complete stage work and recorded practice times and are applied once', () => {
  const { data, files } = inProgressFixture();
  const original = structuredClone(data);
  const seeded = mergeInProgressPracticeMocks({ data, seededCatalogs: [practiceWorkSeed] }, files);
  const preprocessing =
    seeded.data.studentPracticeSnapshots[
      JSON.stringify(['user-student02', 'chuncheon-population'])
    ];
  const visualization =
    seeded.data.studentPracticeSnapshots[
      JSON.stringify(['user-student05', 'regional-living-linkage'])
    ];
  assert.equal(preprocessing.progress.status, 'inProgress');
  assert.equal(preprocessing.progress.completedSteps, 2);
  assert.equal(preprocessing.step, 'preprocessing');
  assert.equal(preprocessing.savedAt, '2026-12-15T00:15:00Z');
  assert.ok(Object.keys(preprocessing.work.missionState.profilingRuns).length);
  assert.equal(visualization.progress.completedSteps, 4);
  assert.equal(visualization.step, 'visualization');
  assert.equal(visualization.savedAt, '2026-12-15T00:00:00Z');
  assert.ok(Object.keys(visualization.work.analysisState.completions).length);
  assert.equal(visualization.work.submissionState.submissions, undefined);
  assert.ok(seeded.seededCatalogs.includes(inProgressExamplesSeed));
  assert.deepEqual(data, original);
  assert.strictEqual(mergeInProgressPracticeMocks(seeded, files), seeded);
});

test('in-progress example migration preserves existing work and submitted records', () => {
  const { data, files } = inProgressFixture();
  const key = JSON.stringify(['user-student02', 'chuncheon-population']);
  data.studentPracticeSnapshots = { [key]: { savedAt: 'actual', work: { keep: true } } };
  data.auxiliary = {
    results: [
      {
        studentId: 'user-student05',
        missionId: 'regional-living-linkage',
        submittedAt: '2026-12-14T01:00:00Z',
      },
    ],
  };
  const seeded = mergeInProgressPracticeMocks({ data }, files).data;
  assert.deepEqual(seeded.studentPracticeSnapshots, data.studentPracticeSnapshots);
  assert.deepEqual(seeded.professorMissionAssignments, data.professorMissionAssignments);
});

test('in-progress example migration does not fabricate work when its source file is unavailable', () => {
  const { data } = inProgressFixture();
  const seeded = mergeInProgressPracticeMocks({ data }, new Map()).data;
  assert.deepEqual(seeded.professorMissionAssignments, data.professorMissionAssignments);
  assert.deepEqual(seeded.studentPracticeSnapshots, {});
});
