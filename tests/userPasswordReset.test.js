import test from 'node:test';
import assert from 'node:assert/strict';
import { resetMockUserPassword } from '../src/services/mockUserPasswordReset.js';
import { initialMockCredential } from '../src/mocks/mockAccountPolicy.js';

test('password reset restores the configured initial credential and preserves other accounts', () => {
  const source = {
    users: [
      { id: 'student', name: '학생', role: 'student', credential: { digest: 'changed' } },
      { id: 'other', credential: { digest: 'keep' } },
    ],
    studentPracticeSnapshots: { saved: { report: 'keep' } },
  };
  const before = structuredClone(source);
  const result = resetMockUserPassword(source, 'student');
  assert.deepEqual(result.users[0].credential, initialMockCredential);
  assert.notEqual(result.users[0].credential, initialMockCredential);
  assert.equal(result.users[0].name, '학생');
  assert.equal(result.users[1], source.users[1]);
  assert.equal(result.studentPracticeSnapshots, source.studentPracticeSnapshots);
  assert.deepEqual(source, before);
  assert.throws(() => resetMockUserPassword(source, 'missing'), /사용자를 찾을 수 없습니다/);
});
