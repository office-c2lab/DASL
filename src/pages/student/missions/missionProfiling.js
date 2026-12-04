import { normalizeDatasetTable } from '../../admin/datasets/datasetFile';
import { buildColumnDistribution } from './missionDistribution';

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
    const values = rows.map(row => String(row[index] ?? '').trim());
    const present = values.filter(value => value !== '');
    const frequencies = new Map();
    present.forEach(value => frequencies.set(value, (frequencies.get(value) ?? 0) + 1));
    const numeric = present.map(value => Number(value.replaceAll(',', '')));
    const isNumeric = numeric.length > 0 && numeric.every(Number.isFinite);
    return {
      name,
      type: !present.length ? '값 없음' : isNumeric ? '숫자' : '문자',
      ...(validChecks.includes('missing') ? { missing: values.length - present.length } : {}),
      ...(validChecks.includes('duplicates')
        ? { duplicates: present.length - frequencies.size }
        : {}),
      ...(validChecks.includes('unique') ? { unique: frequencies.size } : {}),
      ...(validChecks.includes('statistics')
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
      ...(validChecks.includes('distribution')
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
  return {
    versionId: version.id,
    fileAssetId: version.fileAssetId,
    scope: 'full',
    rowCount: rows.length,
    columns,
    checks: validChecks,
    profiles,
  };
}
