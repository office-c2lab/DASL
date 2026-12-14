import { MAX_ANALYSIS_CHART_POINTS } from './missionAnalysisResultData.js';
import {
  parseProfilingNumber,
  profilingText,
} from '../../../../services/profiling/profilingTypes.js';
import { SUPPRESSED_ANALYSIS_CELL } from './analysisPrivacy.js';

export const DEFAULT_OUTLIER_SETTINGS = { method: 'iqr' };
export const getOutlierSettings = settings => ({ method: settings?.method ?? 'iqr' });
export function validateOutlierSettings(settings) {
  const config = getOutlierSettings(settings);
  if (config.method !== 'iqr')
    throw new Error('지원하지 않는 이상값 탐색 방법입니다. IQR로 다시 실행해 주세요.');
  return config;
}
export function outlierConditionLabel(settings) {
  return getOutlierSettings(settings).method === 'iqr' ? 'IQR · 1.5배' : '이전 이상값 탐색';
}
export function runOutlierAnalysis(source, column, settings) {
  validateOutlierSettings(settings);
  const columnIndex = source.columns.indexOf(column);
  const values = source.rows
    .map((row, index) => ({
      row: source.analysisRowNumbers?.[index] ?? index + 1,
      originalRow: Number.isInteger(source.rowIds?.[index])
        ? source.rowIds[index] + 1
        : '확인 불가',
      value:
        row[columnIndex] === SUPPRESSED_ANALYSIS_CELL || !profilingText(row[columnIndex])
          ? null
          : parseProfilingNumber(row[columnIndex]),
    }))
    .filter(item => item.value !== null);
  const minimum = 4;
  if (values.length < minimum)
    throw new Error(`IQR 탐색에는 유효한 숫자 값이 ${minimum}개 이상 필요합니다.`);
  let lower, upper;
  const sorted = values.map(item => item.value).sort((a, b) => a - b);
  const quantile = p => {
    const index = (sorted.length - 1) * p;
    const fraction = index - Math.floor(index);
    return sorted[Math.floor(index)] * (1 - fraction) + sorted[Math.ceil(index)] * fraction;
  };
  const q1 = quantile(0.25),
    q3 = quantile(0.75);
  lower = q1 - 1.5 * (q3 - q1);
  upper = q3 + 1.5 * (q3 - q1);
  if (!Number.isFinite(lower) || !Number.isFinite(upper))
    throw new Error('숫자의 범위가 너무 커서 IQR을 계산할 수 없습니다.');
  const rows = values
    .filter(item => item.value < lower || item.value > upper)
    .map(item => [item.row, item.originalRow, item.value, lower, upper]);
  return {
    columns: ['분석 대상 행', '원본 데이터 행', column, 'IQR 하한', 'IQR 상한'],
    rows: rows.slice(0, 1000),
    truncated: rows.length > 1000,
    rowNumbering: 'analysis-input-before-filters-and-source-before-preprocessing',
    candidateCount: rows.length,
    validCount: values.length,
    chart: {
      kind: 'outlier',
      xLabel: '분석 대상 행',
      yLabel: column,
      points: values.slice(0, MAX_ANALYSIS_CHART_POINTS).map(item => ({
        label: String(item.row),
        value: item.value,
        outlier: item.value < lower || item.value > upper,
      })),
      totalPoints: values.length,
      bounds: [lower, upper],
    },
  };
}
