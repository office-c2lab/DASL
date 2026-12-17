import { v4 as uuidv4 } from 'uuid';
import { mockCredential } from '../mocks/mockData';
import { getMockDomain, mutateMockDomain } from './mockDataRepository';

// Temporary bridge while authentication uses the API and practice uses local mocks.
// Call only with a student already verified by the authentication API.
export function ensureMockStudentIdentity(user, account) {
  if (user.role !== 'student' || !account) return null;
  const existing = getMockDomain().users.find(item => item.username === account);
  if (existing && existing.role !== 'student')
    throw new Error('실습 계정의 역할이 일치하지 않습니다.');
  if (existing?.status === 'active' && existing.name === user.name) return existing.id;

  const student = {
    ...existing,
    id: existing?.id ?? `api-student:${uuidv4()}`,
    username: account,
    name: user.name,
    role: 'student',
    status: 'active',
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    credential: existing?.credential ?? mockCredential,
  };
  mutateMockDomain(data => ({
    ...data,
    users: existing
      ? data.users.map(item => (item.id === existing.id ? student : item))
      : [...data.users, student],
  }));
  return student.id;
}
