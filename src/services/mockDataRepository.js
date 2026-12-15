import { v4 as uuidv4 } from 'uuid';
import {
  createMockDomain,
  mockCredential,
  mockDatasets,
  mockUsers,
  mockFileContents,
} from '../mocks/mockData';
import {
  mergePracticeWorkMocks,
  mergeInProgressPracticeMocks,
  inProgressExamplesSeed,
  practiceWorkSeed,
  mergeSubmissionStateMocks,
  submissionExamplesSeed,
  mergeSubmissionArtifactMocks,
  submissionArtifactsSeed,
} from '../mocks/practiceWorkMockData';
import { removeLinkageDomainData } from './practiceFlowMigration';
import { removeDatasetPurposes } from './datasetCatalogMigration';
import { removeMissionDraftVisibility } from './missionCatalogMigration';
import {
  mergeProfessorStudentMocks,
  professorStudentsSeed,
  professorPracticeSeed,
  mergeProfessorPracticeMocks,
} from '../mocks/professorStudentsMockData';
import { managementMissions } from '../pages/professor/missions/missionManagementData';
import { normalizeDataset } from '../pages/admin/datasets/datasetData';
import { normalizeDatasetInstitutions } from '../pages/admin/datasets/datasetInstitutions';
import { isRestoreMaintenance, useRestoreSystemStore } from '../stores/useRestoreSystemStore';

export const mockDomainKey = 'dasl.mockData';
const listeners = new Set();
let cached;

function parse(key, storage = sessionStorage) {
  try {
    return JSON.parse(storage.getItem(key));
  } catch {
    return null;
  }
}

export function validateMockDomain(data) {
  if (
    !data ||
    !Array.isArray(data.users) ||
    !Array.isArray(data.datasets) ||
    !data.backupSettings ||
    !data.auxiliary ||
    ['missions', 'results', 'feedback', 'reports'].some(key => !Array.isArray(data.auxiliary[key]))
  )
    throw new Error('백업 데이터 구조가 올바르지 않습니다.');
  const unique = values => new Set(values).size === values.length;
  if (
    !unique(data.users.map(user => user.id)) ||
    !unique(data.users.map(user => user.username?.toLowerCase())) ||
    !unique(data.datasets.map(dataset => dataset.id))
  )
    throw new Error('사용자 또는 데이터셋 식별자가 중복되어 있습니다.');
  if (!data.users.some(user => user.role === 'admin' && user.status === 'active'))
    throw new Error('활성 관리자 계정이 필요합니다.');
  for (const user of data.users) {
    if (
      !user.id ||
      !user.username ||
      !user.name ||
      !['admin', 'professor', 'student'].includes(user.role) ||
      !['active', 'inactive'].includes(user.status) ||
      user.credential?.algorithm !== 'PBKDF2' ||
      user.credential?.iterations !== 100000 ||
      !user.credential?.salt ||
      !/^[a-f0-9]{64}$/u.test(user.credential?.digest ?? '')
    )
      throw new Error('사용자 계정 데이터가 올바르지 않습니다.');
  }
  for (const dataset of data.datasets) {
    if (!dataset.id || !dataset.name || !Array.isArray(dataset.versions))
      throw new Error('데이터셋 데이터가 올바르지 않습니다.');
    if (
      !data.users.some(
        user => user.username === dataset.ownerAccount && user.role === dataset.ownerRole
      )
    )
      throw new Error('데이터셋 소유자 계정을 확인할 수 없습니다.');
    if (!unique(dataset.versions.map(version => version.id)))
      throw new Error('데이터셋 버전 식별자가 중복되어 있습니다.');
    if (
      dataset.currentVersionId &&
      !dataset.versions.some(version => version.id === dataset.currentVersionId)
    )
      throw new Error('현재 데이터셋 버전을 찾을 수 없습니다.');
    for (const version of dataset.versions) {
      if (
        !Array.isArray(version.columns) ||
        !Array.isArray(version.preview) ||
        !Array.isArray(version.profiles) ||
        version.columnCount !== version.columns.length ||
        version.rowCount < version.preview.length
      )
        throw new Error('데이터 파일 및 프로파일링 정보가 올바르지 않습니다.');
    }
  }
  const userIds = new Set(data.users.map(user => user.id));
  const datasetIds = new Set(data.datasets.map(dataset => dataset.id));
  const missionIds = new Set(data.auxiliary.missions.map(mission => mission.id));
  const resultIds = new Set(data.auxiliary.results.map(result => result.id));
  if (
    data.auxiliary.missions.some(
      mission =>
        !datasetIds.has(mission.datasetId) ||
        !data.users.some(
          user => user.username === mission.professorAccount && user.role === 'professor'
        )
    ) ||
    data.auxiliary.results.some(
      result => !userIds.has(result.studentId) || !missionIds.has(result.missionId)
    ) ||
    [...data.auxiliary.feedback, ...data.auxiliary.reports].some(
      item => !resultIds.has(item.resultId)
    )
  )
    throw new Error('실습 데이터 간 연결 정보가 올바르지 않습니다.');
  return true;
}

function reconcileRelations(data) {
  const datasets = normalizeDatasetInstitutions(
    data.datasets.map(dataset => ({
      ...dataset,
      registeredBy:
        data.users.find(user => user.username === dataset.registeredAccount)?.name ??
        dataset.registeredBy,
      missions: dataset.missions.map(mission => ({
        ...mission,
        professor:
          data.users.find(user => user.username === mission.professorAccount)?.name ??
          mission.professor,
      })),
    }))
  );
  const missions = datasets.flatMap(dataset =>
    dataset.missions.map(mission => ({ ...mission, datasetId: dataset.id }))
  );
  const missionIds = new Set(missions.map(mission => mission.id));
  const userIds = new Set(data.users.map(user => user.id));
  const results = data.auxiliary.results.filter(
    result => userIds.has(result.studentId) && missionIds.has(result.missionId)
  );
  const resultIds = new Set(results.map(result => result.id));
  return {
    ...data,
    datasets,
    auxiliary: {
      ...data.auxiliary,
      missions,
      results,
      feedback: data.auxiliary.feedback.filter(item => resultIds.has(item.resultId)),
      reports: data.auxiliary.reports.filter(item => resultIds.has(item.resultId)),
    },
  };
}

function seedDomain() {
  const data = createMockDomain();
  const oldUsers = parse('dasl.users')?.state?.users;
  if (Array.isArray(oldUsers)) {
    data.users = [
      ...oldUsers.map(user => ({ ...user, credential: user.credential ?? mockCredential })),
      ...mockUsers.filter(
        seed => !oldUsers.some(user => user.username.toLowerCase() === seed.username.toLowerCase())
      ),
    ];
  }
  const oldDatasets = parse('dasl.datasets')?.state?.datasets;
  if (Array.isArray(oldDatasets)) {
    const migrated = oldDatasets.map(dataset => {
      const seed = mockDatasets.find(item => item.id === dataset.id);
      if (seed && !dataset.versions?.length)
        return {
          ...seed,
          ...dataset,
          source: dataset.source || seed.source,
          ownerRole: dataset.ownerRole || seed.ownerRole,
          ownerAccount: dataset.ownerAccount || seed.ownerAccount,
          missions: seed.missions,
          versions: seed.versions,
          currentVersionId: seed.currentVersionId,
          version: seed.version,
          fileFormat: seed.fileFormat,
          fileSize: seed.fileSize,
          rowCount: seed.rowCount,
          columnCount: seed.columnCount,
        };
      const normalized = normalizeDataset(dataset);
      const ownerAccount =
        normalized.ownerAccount ||
        (normalized.ownerRole === 'admin' ? 'admin01' : `legacy-${dataset.id}`);
      return {
        ...normalized,
        ownerAccount,
        missions: normalized.missions.map(mission => {
          const professor =
            data.users.find(
              user =>
                user.role === 'professor' &&
                (user.username === mission.professorAccount || user.name === mission.professor)
            ) ?? data.users.find(user => user.username === 'professor01');
          return { ...mission, professorAccount: professor.username, professor: professor.name };
        }),
      };
    });
    data.datasets = normalizeDatasetInstitutions([
      ...migrated,
      ...mockDatasets.filter(seed => !migrated.some(dataset => dataset.id === seed.id)),
    ]);
    for (const dataset of data.datasets) {
      if (dataset.ownerAccount && !data.users.some(user => user.username === dataset.ownerAccount))
        data.users.push({
          id: `legacy-${dataset.ownerAccount}`,
          username: dataset.ownerAccount,
          name: dataset.registeredBy || dataset.ownerAccount,
          role: dataset.ownerRole,
          status: 'active',
          createdAt: dataset.createdAt,
          credential: mockCredential,
        });
    }
  }
  const settings = parse('dasl.backups')?.settings;
  if (settings) data.backupSettings = { ...data.backupSettings, ...settings };
  data.datasets = data.datasets.filter(dataset => dataset.purpose !== 'linkage');
  const result = reconcileRelations(data);
  validateMockDomain(result);
  return {
    version: 1,
    revision: uuidv4(),
    seededCatalogs: [professorStudentsSeed, professorPracticeSeed],
    data: removeDatasetPurposes(removeLinkageDomainData(result)),
  };
}

export function getMockDomain() {
  const saved = parse(mockDomainKey, localStorage);
  if (saved?.version === 1 && saved.data) cached = saved;
  if (!cached) {
    cached = seedDomain();
    localStorage.setItem(mockDomainKey, JSON.stringify(cached));
  }
  if (!isRestoreMaintenance(useRestoreSystemStore.getState().operation)) {
    const migratedData = removeMissionDraftVisibility(
      removeDatasetPurposes(removeLinkageDomainData(cached.data))
    );
    const migrated = migratedData === cached.data ? cached : { ...cached, data: migratedData };
    const workExamples = mergePracticeWorkMocks(
      mergeProfessorPracticeMocks(
        mergeProfessorStudentMocks(migrated, managementMissions),
        managementMissions
      ),
      mockFileContents
    );
    const upgraded = mergeSubmissionArtifactMocks(
      mergeInProgressPracticeMocks(
        mergeSubmissionStateMocks(workExamples, mockFileContents),
        mockFileContents
      ),
      mockFileContents
    );
    if (upgraded !== cached) {
      validateMockDomain(upgraded.data);
      upgraded.revision = uuidv4();
      localStorage.setItem(mockDomainKey, JSON.stringify(upgraded));
      cached = upgraded;
    }
  }
  return cached.data;
}

export function assertMockWritable() {
  useRestoreSystemStore.getState().refresh();
  if (isRestoreMaintenance(useRestoreSystemStore.getState().operation))
    throw new Error('시스템 점검 중에는 데이터를 변경할 수 없습니다.');
}

export function replaceMockDomain(data, { internal = false } = {}) {
  if (!internal) assertMockWritable();
  validateMockDomain(data);
  const envelope = {
    version: 1,
    revision: uuidv4(),
    seededCatalogs: [
      professorStudentsSeed,
      professorPracticeSeed,
      practiceWorkSeed,
      inProgressExamplesSeed,
      submissionExamplesSeed,
      submissionArtifactsSeed,
    ],
    data: removeMissionDraftVisibility(
      removeDatasetPurposes(removeLinkageDomainData(structuredClone(data)))
    ),
  };
  localStorage.setItem(mockDomainKey, JSON.stringify(envelope));
  cached = envelope;
  for (const listener of listeners) listener(envelope.data);
  return envelope.data;
}

export function mutateMockDomain(transform) {
  assertMockWritable();
  return replaceMockDomain(reconcileRelations(transform(getMockDomain())));
}

export function subscribeMockDomain(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

window.addEventListener('storage', event => {
  if (event.key !== mockDomainKey) return;
  const data = getMockDomain();
  for (const listener of listeners) listener(data);
});
