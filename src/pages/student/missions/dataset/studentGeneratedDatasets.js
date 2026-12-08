import { LINKAGE_PRIVACY_VERSION } from '../linkage/missionLinkagePrivacy.js';
import { getLinkageResultReadiness } from '../linkage/missionLinkageQuality.js';

export const isStudentGeneratedDataset = dataset => dataset?.origin === 'student-linkage';
export const getStudentLinkageDatasetName = mission =>
  `${mission.title.replace(/\s*(연계\s*)?분석$/, '')} 연계 데이터`;

export function createStudentLinkageDataset(studentId, mission, run, existing = []) {
  if (
    !studentId ||
    !mission ||
    run?.status !== 'success' ||
    run.result?.privacyVersion !== LINKAGE_PRIVACY_VERSION ||
    !getLinkageResultReadiness(run.result, run.config).canComplete
  )
    throw new Error('확정 가능한 연계 결과가 있어야 데이터셋을 생성할 수 있습니다.');
  const id = `student-linkage:${encodeURIComponent(studentId)}:${encodeURIComponent(mission.id)}:${run.id}`;
  const previous = existing.find(dataset => dataset.id === id);
  if (previous) return previous;
  const baseName = getStudentLinkageDatasetName(mission);
  let name = baseName;
  let suffix = 2;
  while (existing.some(dataset => dataset.name === name)) name = `${baseName} (${suffix++})`;
  const createdAt = new Date().toISOString();
  const sources = structuredClone(run.sources ?? []);
  const versionId = `${id}:v1`;
  const version = {
    id: versionId,
    number: 1,
    version: '1.0',
    fileAssetId: `${versionId}:table`,
    fileName: `${run.id}.json`,
    fileFormat: 'JSON',
    storage: 'student-generated-table',
    columns: [...run.result.columns],
    rowCount: run.result.rows.length,
    columnCount: run.result.columns.length,
    tableData: structuredClone(run.result.rows),
    columnTypes: structuredClone(run.result.columnTypes),
    createdAt,
    createdBy: studentId,
  };
  return {
    id,
    name,
    origin: 'student-linkage',
    ownerRole: 'student',
    ownerStudentId: studentId,
    missionId: mission.id,
    scope: 'student',
    active: true,
    category: '기타',
    type: '연계 집계 데이터',
    source: '나의 생성 데이터셋',
    description: sources.map(source => source.name).join(' + '),
    rowCount: version.rowCount,
    columnCount: version.columnCount,
    version: version.version,
    fileFormat: version.fileFormat,
    versions: [version],
    currentVersionId: versionId,
    createdAt,
    provenance: {
      kind: 'linkage',
      runId: run.id,
      sourceId: run.sourceId,
      privacyVersion: LINKAGE_PRIVACY_VERSION,
      config: structuredClone(run.config),
      sources,
    },
  };
}

export function getStudentGeneratedDatasetTable(dataset) {
  if (!isStudentGeneratedDataset(dataset)) throw new Error('학생 생성 데이터셋이 아닙니다.');
  const version = dataset.versions?.find(item => item.id === dataset.currentVersionId);
  if (
    dataset.ownerRole !== 'student' ||
    !dataset.ownerStudentId ||
    dataset.provenance?.privacyVersion !== LINKAGE_PRIVACY_VERSION ||
    version?.storage !== 'student-generated-table' ||
    !Array.isArray(version.columns) ||
    !Array.isArray(version.tableData) ||
    version.tableData.length !== version.rowCount ||
    version.tableData.some(row => !Array.isArray(row) || row.length !== version.columns.length)
  )
    throw new Error('생성 데이터셋의 저장 내용을 확인할 수 없습니다.');
  return structuredClone([version.columns, ...version.tableData]);
}
