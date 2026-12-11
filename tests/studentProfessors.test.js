import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getStudentProfessors,
  setStudentProfessors,
} from '../src/pages/admin/users/student/studentProfessors.js';

test('changing a student’s professors updates both rosters and preserves assignments', () => {
  const data = {
    users: [
      { id: 'student', role: 'student' },
      { id: 'other-student', role: 'student' },
      { id: 'professor-a', role: 'professor' },
      { id: 'professor-b', role: 'professor' },
    ],
    professorStudents: { 'professor-a': ['student', 'other-student'] },
    professorMissionAssignments: [{ studentId: 'student', missionId: 'saved-mission' }],
  };
  const changed = setStudentProfessors(data, 'student', ['professor-b', 'professor-b']);
  assert.deepEqual(
    getStudentProfessors(changed, 'student').map(user => user.id),
    ['professor-b']
  );
  assert.deepEqual(changed.professorStudents['professor-a'], ['other-student']);
  assert.deepEqual(changed.professorStudents['professor-b'], ['student']);
  assert.strictEqual(changed.professorMissionAssignments, data.professorMissionAssignments);
  assert.deepEqual(data.professorStudents['professor-a'], ['student', 'other-student']);
  const multiple = setStudentProfessors(changed, 'student', ['professor-a', 'professor-b']);
  assert.equal(getStudentProfessors(multiple, 'student').length, 2);
  assert.deepEqual(
    getStudentProfessors(setStudentProfessors(multiple, 'student', []), 'student'),
    []
  );
  assert.throws(() => setStudentProfessors(data, 'student', ['missing']));
  assert.throws(() => setStudentProfessors(data, 'student', ['other-student']));
  assert.throws(() => setStudentProfessors(data, 'missing', ['professor-a']));
});
