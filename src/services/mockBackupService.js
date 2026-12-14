import { subtle } from './cryptoCompat.js';
import { createHistoricalDomain, mockFileContents } from '../mocks/mockData';
import { getMockDomain, replaceMockDomain, validateMockDomain } from './mockDataRepository';
import { readMockArtifact, writeMockArtifacts } from './mockBackupDatabase';

const encoder = new TextEncoder();
const digest = async bytes =>
  [...new Uint8Array(await subtle.digest('SHA-256', bytes))]
    .map(value => value.toString(16).padStart(2, '0'))
    .join('');
function archiveError(message, code = 'BACKUP_INTEGRITY') {
  const error = new Error(message);
  error.code = code;
  return error;
}
let seedFiles;
export function ensureMockFiles() {
  if (!seedFiles)
    seedFiles = (async () => {
      const missing = [];
      for (const [id, file] of mockFileContents)
        if (!(await readMockArtifact('files', id))) {
          const blob = new Blob([file.content], { type: file.type });
          missing.push({
            id,
            name: file.name,
            type: file.type,
            blob,
            checksum: await digest(await blob.arrayBuffer()),
          });
        }
      if (missing.length) await writeMockArtifacts('files', missing);
    })().catch(error => {
      seedFiles = undefined;
      throw error;
    });
  return seedFiles;
}

function counts(data, files) {
  return {
    users: data.users.length,
    students: data.users.filter(user => user.role === 'student').length,
    professors: data.users.filter(user => user.role === 'professor').length,
    datasets: data.datasets.length,
    versions: data.datasets.reduce((sum, dataset) => sum + dataset.versions.length, 0),
    rows: data.datasets.reduce((sum, dataset) => sum + (dataset.rowCount ?? 0), 0),
    files: files.length,
    missions: data.auxiliary.missions.length,
    results: data.auxiliary.results.length,
  };
}

export async function captureMockBackup(
  id,
  { data = getMockDomain(), capturedAt = new Date().toISOString() } = {}
) {
  const existing = await readMockArtifact('snapshots', id);
  if (existing) return verifyMockBackup(id);
  await ensureMockFiles();
  const domain = structuredClone(data);
  validateMockDomain(domain);
  const ids = [
    ...new Set(
      domain.datasets.flatMap(dataset =>
        dataset.versions.map(version => version.fileAssetId).filter(Boolean)
      )
    ),
  ].sort();
  const files = [];
  for (const fileId of ids) {
    const file = await readMockArtifact('files', fileId);
    if (!file?.blob)
      throw new Error('백업 대상 원본 파일을 찾을 수 없습니다. 파일을 다시 등록해 주세요.');
    const checksum = await digest(await file.blob.arrayBuffer());
    if (file.checksum && file.checksum !== checksum)
      throw new Error('원본 파일의 무결성 검증에 실패했습니다. 파일을 다시 등록해 주세요.');
    files.push({
      ...file,
      checksum,
      size: file.blob.size,
    });
  }
  const manifest = {
    schemaVersion: 1,
    capturedAt,
    data: domain,
    files: files.map(({ id, name, type, checksum, size }) => ({ id, name, type, checksum, size })),
  };
  const checksum = await digest(encoder.encode(JSON.stringify(manifest)));
  const size =
    encoder.encode(JSON.stringify(manifest)).length +
    files.reduce((sum, file) => sum + file.size, 0);
  const artifact = { id, manifest, files, checksum, size, contents: counts(domain, files) };
  await writeMockArtifacts('snapshots', [artifact]);
  return artifact;
}

export async function verifyMockBackup(id) {
  const artifact = await readMockArtifact('snapshots', id);
  if (!artifact)
    throw archiveError('백업 파일을 찾을 수 없습니다. 새 백업을 생성해 주세요.', 'BACKUP_MISSING');
  if (
    artifact.manifest?.schemaVersion !== 1 ||
    artifact.checksum !== (await digest(encoder.encode(JSON.stringify(artifact.manifest))))
  )
    throw archiveError('백업 데이터의 무결성 검증에 실패했습니다.');
  try {
    validateMockDomain(artifact.manifest.data);
  } catch {
    throw archiveError('백업 데이터 구조와 연결 정보 검증에 실패했습니다.');
  }
  const expectedIds = [
    ...new Set(
      artifact.manifest.data.datasets.flatMap(dataset =>
        dataset.versions.map(version => version.fileAssetId).filter(Boolean)
      )
    ),
  ];
  if (
    artifact.files.length !== artifact.manifest.files.length ||
    expectedIds.length !== artifact.files.length
  )
    throw archiveError('백업 원본 파일 구성이 올바르지 않습니다.');
  for (const expected of artifact.manifest.files) {
    const file = artifact.files.find(item => item.id === expected.id);
    if (
      !expectedIds.includes(expected.id) ||
      !file?.blob ||
      file.blob.size !== expected.size ||
      (await digest(await file.blob.arrayBuffer())) !== expected.checksum
    )
      throw archiveError('백업 원본 파일의 무결성 검증에 실패했습니다.');
  }
  return artifact;
}

export async function applyMockBackup(id) {
  const artifact = await verifyMockBackup(id);
  await writeMockArtifacts(
    'files',
    artifact.files.map(({ id, name, type, blob, checksum }) => ({ id, name, type, blob, checksum }))
  );
  replaceMockDomain(artifact.manifest.data, { internal: true });
  return artifact;
}

export async function verifyAppliedMockBackup(id) {
  const artifact = await verifyMockBackup(id);
  if (
    (await digest(encoder.encode(JSON.stringify(getMockDomain())))) !==
    (await digest(encoder.encode(JSON.stringify(artifact.manifest.data))))
  )
    throw new Error('복구 대상 데이터의 무결성 검증에 실패했습니다.');
  for (const expected of artifact.manifest.files) {
    const file = await readMockArtifact('files', expected.id);
    if (!file?.blob || (await digest(await file.blob.arrayBuffer())) !== expected.checksum)
      throw new Error('복구된 원본 파일 검증에 실패했습니다.');
  }
  return true;
}

export async function ensureHistoricalMockBackup(record) {
  const existing = await readMockArtifact('snapshots', record.id);
  if (existing) return verifyMockBackup(record.id);
  if (!/^example-backup-\d+$/u.test(record.id)) return null;
  const generations = {
    'example-backup-0': 2,
    'example-backup-1': 1,
    'example-backup-2': 1,
    'example-backup-4': 0,
  };
  return captureMockBackup(record.id, {
    data: createHistoricalDomain(generations[record.id] ?? 1),
    capturedAt: record.startedAt ?? record.createdAt,
  });
}

export const snapshotMetadata = artifact => ({
  snapshotId: artifact.id,
  checksum: artifact.checksum,
  size: artifact.size,
  contents: artifact.contents,
  restorable: true,
  integrity: 'verified',
});
