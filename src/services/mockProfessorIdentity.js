import { v4 as uuidv4 } from 'uuid';
import { createMockDomain, mockCredential, mockFileContents } from '../mocks/mockData';
import {
  mergePracticeWorkMocks,
  mergeInProgressPracticeMocks,
  mergeSubmissionStateMocks,
  mergeSubmissionArtifactMocks,
} from '../mocks/practiceWorkMockData';
import { createProfessorWorkspaceMocks } from '../mocks/professorWorkspaceMockData';
import { getMockDomain, mutateMockDomain } from './mockDataRepository';
import { separateConflictingMockAccount } from './mockAccountIsolation';

// Used only after the professor has been authenticated by the API.
export function ensureMockProfessorIdentity(user, account) {
  if (user.role !== 'professor' || !account) return null;
  const data = separateConflictingMockAccount(getMockDomain(), user.role, account);
  const existing = data.users.find(item => item.username === account);
  if (
    existing?.status === 'active' &&
    existing.name === user.name &&
    data.professorMockWorkspaces?.[existing.id]
  )
    return existing.id;
  const professor = {
    ...existing,
    id: existing?.id ?? `api-professor:${uuidv4()}`,
    username: account,
    name: user.name,
    role: 'professor',
    status: 'active',
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    credential: existing?.credential ?? mockCredential,
  };
  const template = mergeSubmissionArtifactMocks(
    mergeInProgressPracticeMocks(
      mergeSubmissionStateMocks(
        mergePracticeWorkMocks({ data: createMockDomain(), seededCatalogs: [] }, mockFileContents),
        mockFileContents
      ),
      mockFileContents
    ),
    mockFileContents
  ).data;
  mutateMockDomain(current => {
    const isolated = separateConflictingMockAccount(current, user.role, account);
    return createProfessorWorkspaceMocks(
      {
        ...isolated,
        users: existing
          ? isolated.users.map(item => (item.id === existing.id ? professor : item))
          : [...isolated.users, professor],
      },
      professor,
      template
    );
  });
  return professor.id;
}
