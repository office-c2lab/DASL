import {
  PROFILING_ANALYSIS_VERSION,
  detectColumnType,
  profilingText,
  parseProfilingNumber,
  isNumericType,
  supportsProfilingCheck,
} from './profilingTypes.js';
import { normalizeDatasetTable } from '../../admin/datasets/datasetFile.js';
import { buildColumnDistribution } from './missionDistribution.js';

export const profilingChecks = [
  { value: 'missing', label: '결측값' },
  { value: 'duplicates', label: '중복값' },
  { value: 'unique', label: '고유값' },
  { value: 'statistics', label: '기초통계' },
  { value: 'distribution', label: '데이터 분포' },
];

export function getMissionDatasetKey(studentId, missionId, datasetId) {
  return JSON.stringify([studentId, missionId, datasetId]);
}

export function runMissionProfiling(dataset, columnNames, checks, table) {
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  if (!version || !Array.isArray(table))
    throw new Error('분석할 원본 데이터를 불러오지 못했습니다.');
  const { columns: allColumns, rows } = normalizeDatasetTable(table);
  if (
    allColumns.length !== version.columns.length ||
    allColumns.some((name, index) => name !== version.columns[index]) ||
    rows.length !== version.rowCount
  )
    throw new Error(
      '원본 파일과 등록된 버전 정보가 일치하지 않습니다. 담당 교수자에게 확인해 주세요.'
    );
  const columns = allColumns.filter(name => columnNames.includes(name));
  const validChecks = profilingChecks
    .filter(check => checks.includes(check.value))
    .map(check => check.value);
  if (!columns.length || !validChecks.length)
    throw new Error('컬럼과 점검 항목을 각각 하나 이상 선택해 주세요.');
  const profiles = columns.map(name => {
    const index = version.columns.indexOf(name);
    const rawValues = rows.map(row => row[index]);
    const type = detectColumnType(name, rawValues);
    const appliedChecks = validChecks.filter(check => supportsProfilingCheck(type, check));
    const values = rawValues.map(profilingText);
    const present = values.filter(value => value !== '');
    const frequencies = new Map();
    present.forEach(value => frequencies.set(value, (frequencies.get(value) ?? 0) + 1));
    const isNumeric = isNumericType(type);
    const numeric = isNumeric
      ? rawValues.filter(value => profilingText(value) !== '').map(parseProfilingNumber)
      : [];
    return {
      name,
      ...type,
      checks: appliedChecks,
      ...(appliedChecks.includes('missing') ? { missing: values.length - present.length } : {}),
      ...(appliedChecks.includes('duplicates')
        ? { duplicates: present.length - frequencies.size }
        : {}),
      ...(appliedChecks.includes('unique') ? { unique: frequencies.size } : {}),
      ...(appliedChecks.includes('statistics')
        ? {
            statistics: isNumeric
              ? {
                  min: numeric.reduce((min, value) => Math.min(min, value), Infinity),
                  max: numeric.reduce((max, value) => Math.max(max, value), -Infinity),
                  mean: numeric.reduce((sum, value) => sum + value / numeric.length, 0),
                }
              : null,
          }
        : {}),
      ...(appliedChecks.includes('distribution')
        ? {
            distribution: buildColumnDistribution({
              frequencies,
              numericValues: numeric,
              isNumeric,
              totalCount: values.length,
              missingCount: values.length - present.length,
            }),
          }
        : {}),
    };
  });
  if (!profiles.some(profile => profile.checks.length))
    throw new Error(
      '기초통계는 숫자형 컬럼에서만 실행할 수 있습니다. 다른 점검 항목을 선택해 주세요.'
    );
  return {
    analysisVersion: PROFILING_ANALYSIS_VERSION,
    versionId: version.id,
    fileAssetId: version.fileAssetId,
    scope: 'full',
    rowCount: rows.length,
    columns,
    checks: validChecks,
    profiles,
  };
}
