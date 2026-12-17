import { v4 as uuidv4 } from 'uuid';
import { mockCredential } from '../mocks/mockData';
import { getMockDomain, mutateMockDomain } from './mockDataRepository';
import { separateConflictingMockAccount } from './mockAccountIsolation';

// Temporary bridge while authentication uses the API and practice uses local mocks.
// Call only with a student already verified by the authentication API.
export function ensureMockStudentIdentity(user, account, { studentId } = {}) {
  if (user.role !== 'student' || !account) return null;
  const isolated = separateConflictingMockAccount(getMockDomain(), user.role, account);
  const existing = isolated.users.find(item => item.username === account);
  if (studentId && existing && studentId !== existing.id)
    throw new Error('학생 실습 정보가 변경되었습니다. 다시 로그인해 주세요.');
  if (!existing && studentId && getMockDomain().users.some(item => item.id === studentId))
    throw new Error('학생 실습 정보가 변경되었습니다. 다시 로그인해 주세요.');
  if (existing?.status === 'active' && existing.name === user.name) return existing.id;

  const student = {
    ...existing,
    id: existing?.id ?? studentId ?? `api-student:${uuidv4()}`,
    username: account,
    name: user.name,
    role: 'student',
    status: 'active',
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    credential: existing?.credential ?? mockCredential,
  };
  mutateMockDomain(data => {
    const current = separateConflictingMockAccount(data, user.role, account);
    return {
      ...current,
      users: existing
        ? current.users.map(item => (item.id === existing.id ? student : item))
        : [...current.users, student],
    };
  });
  return student.id;
}
