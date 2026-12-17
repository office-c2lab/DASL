import test from 'node:test';
import assert from 'node:assert/strict';
import { getMockMissionPracticeRows } from '../src/mocks/missionPracticeMockData.js';
import {
  getProfessorPracticeRows,
  savePracticeFeedback,
  filterProfessorPracticeRows,
  getPracticeSummary,
  getPracticeStageLabel,
  formatLastPracticeAt,
} from '../src/pages/professor/students/progress/practiceProgress.js';
import {
  mergeProfessorPracticeMocks,
  professorPracticeSeed,
} from '../src/mocks/professorStudentsMockData.js';

const actor = { role: 'professor', account: 'professor01' };

test('practice examples work with API mission IDs and retain status, search and stage filters', () => {
  const mission = { id: '47ebaebe-3512-4e98-a8a5-4a5d6f6b7cab', title: '인구 변화 분석' };
  const rows = getMockMissionPracticeRows(mission);
  assert.equal(rows.length, 8);
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.ok(rows.every(row => row.mission.id === mission.id));
  assert.equal(filterProfessorPracticeRows(rows, { missionId: mission.id }).length, 8);
  assert.equal(filterProfessorPracticeRows(rows, { missionId: 'other' }).length, 0);
  assert.equal(filterProfessorPracticeRows(rows, { status: 'notStarted' }).length, 1);
  assert.equal(filterProfessorPracticeRows(rows, { status: 'inProgress' }).length, 5);
  assert.equal(filterProfessorPracticeRows(rows, { status: 'submitted' }).length, 2);
  assert.equal(filterProfessorPracticeRows(rows, { query: '김민준' }).length, 1);
  assert.equal(getPracticeStageLabel(rows[3]), '데이터 분석');
  assert.equal(rows[7].percent, 100);
  assert.deepEqual(getMockMissionPracticeRows(null), []);
});
function fixture() {
  return {
    users: [
      { id: 'prof', username: actor.account, role: 'professor', status: 'active' },
      { id: 'one', username: 'student01', name: '김민준', role: 'student' },
      { id: 'two', username: 'student02', name: '이서연', role: 'student' },
    ],
    professorMissions: [
      { id: 'mine', title: '인구 변화 분석', ownerAccount: actor.account },
      { id: 'other', title: '타 교수 미션', ownerAccount: 'professor02' },
    ],
    professorMissionAssignments: [
      {
        id: 'a',
        professorId: 'prof',
        studentId: 'one',
        missionId: 'mine',
        practiceProgress: { status: 'inProgress', completedSteps: 4 },
      },
      { id: 'b', professorId: 'prof', studentId: 'two', missionId: 'mine' },
    ],
    auxiliary: { results: [], feedback: [] },
  };
}

test('progress is scoped to the assigning professor and existing students/missions', () => {
  const data = fixture();
  data.professorMissionAssignments.push(
    { ...data.professorMissionAssignments[0], id: 'duplicate' },
    { professorId: 'prof', studentId: 'missing', missionId: 'mine' },
    { professorId: 'prof', studentId: 'one', missionId: 'other' },
    { professorId: 'other-prof', studentId: 'two', missionId: 'mine' }
  );
  const rows = getProfessorPracticeRows(data, actor);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].percent, 67);
  assert.equal(rows[1].status, 'notStarted');
  assert.deepEqual(getProfessorPracticeRows(data, { role: 'student', account: actor.account }), []);
  data.users[0].status = 'inactive';
  assert.deepEqual(getProfessorPracticeRows(data, actor), []);
});

test('live progress and new submissions override examples and older reviews', () => {
  const data = fixture();
  data.auxiliary.results.push({
    id: 'result',
    studentId: 'one',
    missionId: 'mine',
    submittedAt: '2026-12-01',
  });
  data.auxiliary.feedback.push({
    resultId: 'result',
    professorAccount: actor.account,
    content: '검토 완료',
  });
  assert.equal(getProfessorPracticeRows(data, actor)[0].status, 'reviewed');
  const rows = getProfessorPracticeRows(data, actor, (mission, student) =>
    student.id === 'one'
      ? { status: 'submitted', completedSteps: 7, hasSubmission: true, submittedAt: '2026-12-02' }
      : { status: 'inProgress', completedSteps: 2 }
  );
  assert.equal(rows[0].status, 'submitted');
  assert.equal(rows[0].percent, 100);
  assert.equal(rows[0].feedback, undefined);
  assert.equal(rows[1].percent, 33);
});

test('unassigned participants can be reviewed by the mission creator and retain reviewer attribution', () => {
  const data = fixture();
  data.professorMissionAssignments = [];
  const submittedAt = '2026-12-16T01:00:00Z';
  const key = JSON.stringify(['one', 'mine']);
  data.studentPracticeSnapshots = {
    [key]: {
      studentId: 'one',
      missionId: 'mine',
      progress: { status: 'submitted', completedSteps: 6, hasSubmission: true, submittedAt },
    },
    other: {
      studentId: 'two',
      missionId: 'other',
      progress: { status: 'submitted', completedSteps: 6, hasSubmission: true, submittedAt },
    },
  };
  const original = structuredClone(data);
  const rows = getProfessorPracticeRows(data, actor);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].mission.ownerAccount, actor.account);
  assert.equal(rows[0].student.id, 'one');
  const saved = savePracticeFeedback(data, actor, 'one', 'mine', '검토 의견', {
    submittedAt,
    reviewedAt: '2026-12-16T02:00:00Z',
  });
  assert.equal(saved.practiceReviews[key].professorAccount, actor.account);
  assert.equal(getProfessorPracticeRows(saved, actor)[0].status, 'reviewed');
  assert.throws(() =>
    savePracticeFeedback(data, actor, 'two', 'other', '검토 의견', { submittedAt })
  );
  assert.deepEqual(data, original);
});

test('filters combine status, mission, and trimmed name/username search', () => {
  const data = fixture();
  const rows = getProfessorPracticeRows(data, actor);
  for (const query of [' 김민준 ', 'STUDENT01'])
    assert.equal(
      filterProfessorPracticeRows(rows, { query, missionId: 'mine', status: 'inProgress' }).length,
      1
    );
  assert.equal(filterProfessorPracticeRows(rows, { missionId: 'other' }).length, 0);
  assert.equal(
    filterProfessorPracticeRows(rows, { query: '김민준', status: 'notStarted' }).length,
    0
  );
});

test('example migration preserves real assignments and existing progress, and runs once', () => {
  const data = fixture();
  const envelope = { data };
  const migrated = mergeProfessorPracticeMocks(envelope, data.professorMissions);
  assert.ok(migrated.seededCatalogs.includes(professorPracticeSeed));
  assert.deepEqual(migrated.data.professorMissionAssignments, data.professorMissionAssignments);
  assert.strictEqual(mergeProfessorPracticeMocks(migrated, []), migrated);
});

test('progress summary and submitted filter include reviewed results without changing review status', () => {
  const rows = ['notStarted', 'inProgress', 'submitted', 'reviewed'].map((status, index) => ({
    id: index,
    status,
    student: { name: '학생' },
    mission: { id: 'mine' },
  }));
  assert.deepEqual(getPracticeSummary(rows), {
    total: 4,
    notStarted: 1,
    inProgress: 1,
    submitted: 2,
  });
  assert.deepEqual(
    filterProfessorPracticeRows(rows, { status: 'submitted' }).map(row => row.status),
    ['submitted', 'reviewed']
  );
  assert.deepEqual(getPracticeSummary([]), {
    total: 0,
    notStarted: 0,
    inProgress: 0,
    submitted: 0,
  });
});

test('current stage uses saved step with a completion-based fallback and final states', () => {
  assert.equal(getPracticeStageLabel({ status: 'notStarted', completedSteps: 0 }), '—');
  assert.equal(getPracticeStageLabel({ status: 'inProgress', completedSteps: 3 }), '데이터 분석');
  assert.equal(
    getPracticeStageLabel({ status: 'inProgress', completedSteps: 4, currentStep: 'analysis' }),
    '데이터 분석'
  );
  assert.equal(
    getPracticeStageLabel({ status: 'inProgress', completedSteps: 4, currentStep: 'overview' }),
    '시각화 및 대시보드'
  );
  for (const status of ['submitted', 'reviewed'])
    assert.equal(getPracticeStageLabel({ status, currentStep: 'submission' }), '실습 완료');
});

test('recent practice uses student checkpoint time and excludes unstarted and professor review activity', () => {
  const data = fixture();
  data.studentPracticeSnapshots = {
    [JSON.stringify(['one', 'mine'])]: {
      step: 'analysis',
      savedAt: '2026-12-15T00:30:00Z',
      progress: { status: 'inProgress', completedSteps: 3 },
    },
    [JSON.stringify(['two', 'mine'])]: {
      savedAt: '2026-12-15T00:00:00Z',
      progress: { status: 'notStarted', completedSteps: 0 },
    },
  };
  const rows = getProfessorPracticeRows(data, actor);
  assert.equal(rows[0].currentStep, 'analysis');
  assert.equal(rows[0].lastPracticedAt, '2026-12-15T00:30:00Z');
  assert.equal(formatLastPracticeAt(rows[0].lastPracticedAt), '12.15 09:30');
  assert.equal(rows[1].lastPracticedAt, null);
  assert.equal(formatLastPracticeAt(null), '—');
  assert.equal(formatLastPracticeAt('invalid'), '—');
});
