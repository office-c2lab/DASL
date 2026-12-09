import { getLinkageBasicStatistics } from '../linkage/missionLinkageEngine.js';
import {
  getStudentGeneratedDatasetTable,
  getStudentLinkageDatasetName,
  isStudentGeneratedDataset,
} from '../dataset/studentGeneratedDatasets.js';
import {
  getLinkageColumnRestriction,
  isPersonalLinkageInput,
  MINIMUM_LINKAGE_GROUP_SIZE,
  SUPPRESSED_LINKAGE_CELL,
} from '../linkage/missionLinkagePrivacy.js';

export const getMissionAnalysisKey = (studentId, missionId) =>
  JSON.stringify([studentId, missionId]);
export const getAnalysisDatasetName = getStudentLinkageDatasetName;

export function getAnalysisTargets(mission, inputs, completion, generatedDatasets = []) {
  const targets = inputs
    .filter(input => !generatedDatasets.some(dataset => dataset.id === input.id))
    .map(input => ({
      id: `preprocessed:${input.id}`,
      datasetId: input.id,
      name: input.name,
      kind: 'preprocessed',
      fingerprint: input.fingerprint,
      source: input,
    }));
  for (const dataset of generatedDatasets.filter(
    dataset => isStudentGeneratedDataset(dataset) && dataset.active !== false
  )) {
    const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
    const prepared = inputs.find(input => input.id === dataset.id);
    const [columns, ...rows] = getStudentGeneratedDatasetTable(dataset);
    targets.push({
      id: `linked:${dataset.provenance.runId}`,
      datasetId: dataset.id,
      name: dataset.name,
      kind: 'linked',
      sourceNames: dataset.provenance.sources.map(source => source.name),
      fingerprint:
        prepared?.fingerprint ?? JSON.stringify([dataset.id, version.id, version.fileAssetId]),
      source: prepared ?? {
        columns,
        rows,
        rowIds: rows.map((_, index) => index),
        columnTypes: version.columnTypes,
        versionId: version.id,
        fileAssetId: version.fileAssetId,
      },
    });
  }
  if (
    completion?.status === 'success' &&
    completion.result &&
    !generatedDatasets.some(dataset => dataset.provenance?.runId === completion.id)
  )
    targets.push({
      id: `linked:${completion.id}`,
      name: getAnalysisDatasetName(mission),
      kind: 'linked',
      fingerprint: JSON.stringify([completion.sourceId, completion.id]),
      source: completion.result,
    });
  return targets;
}

export function getAnalysisColumns(target) {
  if (!target) return [];
  const { source } = target;
  return source.columns.filter(
    column =>
      !getLinkageColumnRestriction(source, column) &&
      ['integer', 'real'].includes(source.types?.[column] ?? source.columnTypes?.[column])
  );
}

export function runMissionAnalysis(target, columns) {
  const allowed = getAnalysisColumns(target);
  if (
    !columns.length ||
    new Set(columns).size !== columns.length ||
    columns.some(column => !allowed.includes(column))
  )
    throw new Error('분석할 수 있는 숫자 컬럼을 선택해 주세요.');
  if (!target.source.rows.length) throw new Error('분석 대상 데이터가 없습니다.');
  const stats = getLinkageBasicStatistics({
    ...target.source,
    columnTypes: { ...target.source.columnTypes, ...target.source.types },
  }).filter(stat => columns.includes(stat.column));
  if (!stats.some(stat => stat.mean !== null))
    throw new Error('분석 가능한 값이 없습니다. 결측값과 표시 제한을 확인해 주세요.');
  return stats.map(stat =>
    target.kind === 'preprocessed' &&
    isPersonalLinkageInput(target.source) &&
    stat.count < MINIMUM_LINKAGE_GROUP_SIZE
      ? {
          ...stat,
          min: SUPPRESSED_LINKAGE_CELL,
          max: SUPPRESSED_LINKAGE_CELL,
          mean: SUPPRESSED_LINKAGE_CELL,
          count: SUPPRESSED_LINKAGE_CELL,
        }
      : stat
  );
}
