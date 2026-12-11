import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMissionAssignmentContext,
  saveMissionAssignments,
} from '../src/pages/professor/students/assignments/missionAssignments.js';

const actor = { role: 'professor', account: 'professor01' };
function fixture() {
  return {
    users: [
      { id: 'prof', role: 'professor', username: actor.account, status: 'active' },
      { id: 'other-prof', role: 'professor', username: 'professor02', status: 'active' },
      { id: 'assigned', role: 'student', name: '담당 학생' },
      { id: 'created', role: 'student', name: '등록 학생', createdByUserId: 'prof' },
      { id: 'outside', role: 'student', name: '다른 학생' },
    ],
    professorMissions: [
      { id: 'mine', ownerAccount: actor.account },
      { id: 'other', ownerAccount: 'professor02' },
    ],
    professorStudents: { prof: ['assigned'] },
    professorMissionAssignments: [
      {
        id: 'existing',
        professorId: 'prof',
        missionId: 'mine',
        studentId: 'assigned',
        assignedAt: 'original',
      },
      { id: 'foreign', professorId: 'other-prof', missionId: 'other', studentId: 'outside' },
    ],
    auxiliary: { results: [{ studentId: 'assigned', missionId: 'mine' }] },
  };
}

test('assignment candidates follow student access and assignment counts deduplicate', () => {
  const data = fixture();
  data.professorMissionAssignments.push({ ...data.professorMissionAssignments[0] });
  const context = getMissionAssignmentContext(data, actor, 'mine');
  assert.deepEqual(
    context.students.map(user => user.id),
    ['assigned', 'created']
  );
  assert.deepEqual(context.assignedIds, ['assigned']);
  assert.equal(getMissionAssignmentContext(data, actor, 'other'), null);
  assert.equal(
    getMissionAssignmentContext(data, { role: 'student', account: actor.account }, 'mine'),
    null
  );
});

test('saving assignments is scoped and preserves records, original assignment dates, and saved work', () => {
  const data = fixture();
  const snapshot = structuredClone(data);
  const saved = saveMissionAssignments(data, actor, 'mine', ['assigned', 'created', 'created'], {
    expectedStudentIds: ['assigned'],
    assignedAt: 'now',
  });
  assert.equal(saved.professorMissionAssignments.length, 3);
  assert.equal(
    saved.professorMissionAssignments.find(item => item.id === 'existing').assignedAt,
    'original'
  );
  assert.equal(
    saved.professorMissionAssignments.find(item => item.studentId === 'created').assignedAt,
    'now'
  );
  const cleared = saveMissionAssignments(saved, actor, 'mine', [], {
    expectedStudentIds: ['created', 'assigned'],
  });
  assert.deepEqual(cleared.professorMissionAssignments, [data.professorMissionAssignments[1]]);
  assert.strictEqual(cleared.users, data.users);
  assert.strictEqual(cleared.auxiliary, data.auxiliary);
  assert.deepEqual(data, snapshot);
});

test('invalid students, foreign missions, inactive professors, and stale saves are rejected', () => {
  const data = fixture();
  assert.throws(() => saveMissionAssignments(data, actor, 'mine', ['outside']));
  assert.throws(() => saveMissionAssignments(data, actor, 'other', ['assigned']));
  assert.throws(() =>
    saveMissionAssignments(data, actor, 'mine', ['created'], { expectedStudentIds: [] })
  );
  data.users[0].status = 'inactive';
  assert.throws(() => saveMissionAssignments(data, actor, 'mine', ['assigned']));
});

test('saving leaves inaccessible historical assignments intact', () => {
  const data = fixture();
  const historical = {
    id: 'historical',
    professorId: 'prof',
    missionId: 'mine',
    studentId: 'outside',
  };
  data.professorMissionAssignments.push(historical);
  const saved = saveMissionAssignments(data, actor, 'mine', []);
  assert.ok(saved.professorMissionAssignments.includes(historical));
  assert.deepEqual(getMissionAssignmentContext(saved, actor, 'mine').assignedIds, []);
});
