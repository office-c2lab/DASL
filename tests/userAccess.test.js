import test from 'node:test';
import assert from 'node:assert/strict';
import { canDeleteUser, canManageUser } from '../src/pages/admin/users/userAccess.js';

test('professors can access assigned students or students they created', () => {
  const professor = { id: 'prof-a', username: 'prof-a', role: 'professor', status: 'active' };
  const assigned = { id: 'assigned', role: 'student', createdByUserId: 'admin' };
  const created = { id: 'created', role: 'student', createdByUserId: professor.id };
  const both = { id: 'both', role: 'student', createdByUserId: professor.id };
  const other = { id: 'other', role: 'student', createdByUserId: 'prof-b' };
  const legacy = { id: 'legacy', role: 'student' };
  const data = {
    users: [professor, assigned, created, both, other, legacy],
    professorStudents: { [professor.id]: [assigned.id, both.id] },
  };
  const actor = { role: 'professor', account: professor.username };
  assert.deepEqual(
    data.users.filter(user => canManageUser(data, actor, user)).map(user => user.id),
    ['assigned', 'created', 'both']
  );
  assert.equal(canManageUser(data, actor, legacy), false);
  assert.equal(canManageUser(data, actor, professor), false);
  assert.equal(canManageUser(data, actor, { role: 'student' }, { creating: true }), true);
  assert.equal(canManageUser(data, { role: 'professor', account: 'missing' }, assigned), false);
  assert.equal(
    canManageUser(data, { role: 'student', account: professor.username }, assigned),
    false
  );
  assert.equal(canManageUser(data, { role: 'admin' }, other), true);
  const detached = { ...data, professorStudents: {} };
  assert.equal(canManageUser(detached, actor, assigned), false);
  assert.equal(canManageUser(detached, actor, created), true);
  const inactive = {
    ...data,
    users: data.users.map(user =>
      user.id === professor.id ? { ...user, status: 'inactive' } : user
    ),
  };
  assert.equal(canManageUser(inactive, actor, created), false);
});

test('only administrators can delete non-administrator accounts', () => {
  const professor = { id: 'prof', username: 'professor01', role: 'professor', status: 'active' };
  const student = { id: 'student', role: 'student', createdByUserId: professor.id };
  const admin = { id: 'admin', role: 'admin' };
  const data = { users: [professor, student, admin] };
  const actor = { role: 'professor', account: professor.username };
  assert.equal(canManageUser(data, actor, student), true);
  assert.equal(canDeleteUser(data, actor, student), false);
  assert.equal(canDeleteUser(data, { role: 'student' }, student), false);
  assert.equal(canDeleteUser(data, { role: 'admin' }, student), true);
  assert.equal(canDeleteUser(data, { role: 'admin' }, professor), true);
  assert.equal(canDeleteUser(data, { role: 'admin' }, admin), false);
  assert.equal(canDeleteUser(data, { role: 'admin' }, undefined), false);
});
