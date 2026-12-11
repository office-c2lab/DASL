import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getProfessorPracticeRows,
  filterProfessorPracticeRows,
} from '../src/pages/professor/students/progress/practiceProgress.js';
import {
  mergeProfessorPracticeMocks,
  professorPracticeSeed,
} from '../src/mocks/professorStudentsMockData.js';

const actor = { role: 'professor', account: 'professor01' };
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
  assert.equal(rows[0].percent, 57);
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
  assert.equal(rows[1].percent, 29);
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
