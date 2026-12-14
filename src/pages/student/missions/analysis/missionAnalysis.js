import { getAnalysisBasicStatistics } from './analysisStatistics.js';
import {
  getAnalysisColumnRestriction,
  isPersonalAnalysisInput,
  MINIMUM_ANALYSIS_GROUP_SIZE,
  SUPPRESSED_ANALYSIS_CELL,
} from './analysisPrivacy.js';

export const getMissionAnalysisKey = (studentId, missionId) =>
  JSON.stringify([studentId, missionId]);
export function getAnalysisTargets(_mission, inputs) {
  return inputs.map(input => ({
    id: `preprocessed:${input.id}`,
    datasetId: input.id,
    name: input.name,
    kind: 'preprocessed',
    fingerprint: input.fingerprint,
    source: input,
  }));
}

export function getAnalysisColumns(target) {
  if (!target) return [];
  const { source } = target;
  return source.columns.filter(
    column =>
      !getAnalysisColumnRestriction(source, column) &&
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
  const stats = getAnalysisBasicStatistics({
    ...target.source,
    columnTypes: { ...target.source.columnTypes, ...target.source.types },
  }).filter(stat => columns.includes(stat.column));
  if (!stats.some(stat => stat.mean !== null))
    throw new Error('분석 가능한 값이 없습니다. 결측값과 표시 제한을 확인해 주세요.');
  return stats.map(stat =>
    target.kind === 'preprocessed' &&
    isPersonalAnalysisInput(target.source) &&
    stat.count < MINIMUM_ANALYSIS_GROUP_SIZE
      ? {
          ...stat,
          min: SUPPRESSED_ANALYSIS_CELL,
          max: SUPPRESSED_ANALYSIS_CELL,
          mean: SUPPRESSED_ANALYSIS_CELL,
          count: SUPPRESSED_ANALYSIS_CELL,
        }
      : stat
  );
}
