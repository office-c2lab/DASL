import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sliceStudentMissionWork,
  saveStudentCheckpoint,
  mergeRestoredMissionWork,
  replaceRestoredMissionWork,
  hasStudentMissionWork,
} from '../src/pages/student/missions/shared/practiceCheckpoint.js';
import { getPracticeInspection } from '../src/pages/professor/students/progress/practiceInspection.js';
import { getProfessorPracticeRows } from '../src/pages/professor/students/progress/practiceProgress.js';

const actor = { role: 'student', account: 'student01' };
const key = JSON.stringify(['student', 'mission']);
const datasetKey = JSON.stringify(['student', 'mission', 'data']);
function fixture() {
  const data = {
    users: [
      { id: 'student', username: actor.account, role: 'student', status: 'active' },
      { id: 'prof', username: 'professor01', role: 'professor', status: 'active' },
      { id: 'admin', username: 'admin01', role: 'admin', status: 'active' },
    ],
    professorMissions: [{ id: 'mission', title: '실습', ownerAccount: 'professor01' }],
    professorMissionAssignments: [
      {
        professorId: 'prof',
        studentId: 'student',
        missionId: 'mission',
        practiceProgress: { status: 'submitted', completedSteps: 7 },
      },
    ],
    datasets: [],
  };
  const work = {
    missionState: {
      datasetSelections: {
        student: { mission: 'data', another: 'other-data' },
        other: { mission: 'private-data' },
      },
      qualityIssues: {
        [datasetKey]: [{ notes: '학생의 검토' }],
        [JSON.stringify(['other', 'mission', 'data'])]: [{ notes: '다른 학생' }],
      },
      studentDatasets: {
        student: {
          generated: { id: 'generated', ownerStudentId: 'student', missionId: 'mission' },
          other: { id: 'other', ownerStudentId: 'student', missionId: 'another' },
        },
      },
    },
    submissionState: {
      drafts: {
        [key]: { interpretation: '작성 내용' },
        [JSON.stringify(['student', 'another'])]: { interpretation: '다른 미션' },
      },
    },
  };
  return { data, work };
}

test('checkpoints isolate one student and mission, deep copy work, and preserve other snapshots', () => {
  const { data, work } = fixture();
  data.studentPracticeSnapshots = { untouched: { savedAt: 'before' } };
  const saved = saveStudentCheckpoint(
    data,
    actor,
    'mission',
    'profiling',
    work,
    { status: 'inProgress', completedSteps: 1 },
    'now'
  );
  const snapshot = saved.studentPracticeSnapshots[key];
  assert.deepEqual(snapshot.work.missionState.datasetSelections, { student: { mission: 'data' } });
  assert.deepEqual(Object.keys(snapshot.work.missionState.qualityIssues), [datasetKey]);
  assert.equal(snapshot.work.missionState.studentDatasets, undefined);
  assert.deepEqual(Object.keys(snapshot.work.submissionState.drafts), [key]);
  assert.equal(saved.studentPracticeSnapshots.untouched.savedAt, 'before');
  work.missionState.qualityIssues[datasetKey][0].notes = '이후 수정';
  assert.equal(snapshot.work.missionState.qualityIssues[datasetKey][0].notes, '학생의 검토');
  assert.equal(data.studentPracticeSnapshots[key], undefined);
});

test('managers read the published snapshot even without student session data and mock completion does not override it', () => {
  const { data, work } = fixture();
  const saved = saveStudentCheckpoint(
    data,
    actor,
    'mission',
    'dataset',
    work,
    { status: 'notStarted', completedSteps: 0 },
    'now'
  );
  const professor = { role: 'professor', account: 'professor01' };
  const admin = { role: 'admin', account: 'admin01' };
  assert.equal(getProfessorPracticeRows(saved, professor)[0].status, 'notStarted');
  for (const viewer of [professor, admin]) {
    const view = getPracticeInspection(saved, viewer, 'student', 'mission', {});
    assert.equal(view.reportDraft.report.interpretation, '작성 내용');
    assert.equal(view.savedAt, 'now');
  }
  assert.equal(
    getPracticeInspection(saved, { role: 'admin', account: 'missing' }, 'student', 'mission'),
    null
  );
  const unassigned = { ...saved, professorMissionAssignments: [] };
  assert.equal(getProfessorPracticeRows(unassigned, admin).length, 1);
  assert.equal(getProfessorPracticeRows(unassigned, professor).length, 0);
});

test('only the authenticated active student can publish, and invalid missions or steps are rejected', () => {
  const { data, work } = fixture();
  const progress = { status: 'notStarted', completedSteps: 0 };
  for (const invalid of [
    { role: 'professor', account: 'professor01' },
    { role: 'admin', account: 'admin01' },
    { role: 'student', account: 'missing' },
  ])
    assert.throws(() =>
      saveStudentCheckpoint(data, invalid, 'mission', 'dataset', work, progress, 'now')
    );
  assert.throws(() =>
    saveStudentCheckpoint(data, actor, 'missing', 'dataset', work, progress, 'now')
  );
  assert.throws(() =>
    saveStudentCheckpoint(data, actor, 'mission', 'invalid', work, progress, 'now')
  );
  data.users[0].status = 'inactive';
  assert.throws(() =>
    saveStudentCheckpoint(data, actor, 'mission', 'dataset', work, progress, 'now')
  );
});

test('resuming merges saved work without removing other students or missions', () => {
  const { work } = fixture();
  const saved = sliceStudentMissionWork(work, 'student', 'mission');
  const current = {
    datasetSelections: { student: { another: 'keep' }, other: { mission: 'keep-other' } },
    qualityIssues: { unrelated: [{ notes: 'keep' }] },
  };
  const merged = mergeRestoredMissionWork(current, saved.missionState);
  assert.equal(merged.datasetSelections.student.mission, 'data');
  assert.equal(merged.datasetSelections.student.another, 'keep');
  assert.equal(merged.datasetSelections.other.mission, 'keep-other');
  assert.equal(merged.qualityIssues.unrelated[0].notes, 'keep');
  assert.equal(hasStudentMissionWork({ missionState: merged }, 'student', 'mission'), true);
  assert.equal(hasStudentMissionWork({}, 'student', 'mission'), false);
});

test('an authorized example reset replaces one mission and clears stale submitted and edited work', () => {
  const otherKey = JSON.stringify(['student', 'another-mission']);
  const anotherStudentKey = JSON.stringify(['another-student', 'mission']);
  const current = {
    drafts: { [key]: { interpretation: 'old' }, [otherKey]: { interpretation: 'keep' } },
    submissions: {
      [key]: [{ id: 'old-submission' }],
      [anotherStudentKey]: [{ id: 'keep-submission' }],
    },
    edits: { [key]: { report: { interpretation: 'old-edit' } } },
    revisions: { [key]: { report: { interpretation: 'old-revision' } } },
  };
  const original = structuredClone(current);
  const result = replaceRestoredMissionWork(
    current,
    { drafts: { [key]: { interpretation: 'new mock' } } },
    'student',
    'mission'
  );
  assert.deepEqual(result.drafts[key], { interpretation: 'new mock' });
  assert.equal(result.submissions[key], undefined);
  assert.equal(result.edits[key], undefined);
  assert.equal(result.revisions[key], undefined);
  assert.deepEqual(result.submissions[anotherStudentKey], current.submissions[anotherStudentKey]);
  assert.deepEqual(result.drafts[otherKey], current.drafts[otherKey]);
  assert.deepEqual(current, original);
  const selection = replaceRestoredMissionWork(
    {
      datasetSelections: {
        student: { mission: 'old-dataset', other: 'keep' },
        another: { mission: 'keep' },
      },
      profilingRuns: { [datasetKey]: { id: 'old-run' } },
    },
    { datasetSelections: { student: { mission: 'mock-dataset' } } },
    'student',
    'mission'
  );
  assert.deepEqual(selection.datasetSelections, {
    student: { mission: 'mock-dataset', other: 'keep' },
    another: { mission: 'keep' },
  });
  assert.equal(selection.profilingRuns[datasetKey], undefined);
});
