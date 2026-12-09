import { MAX_ANALYSIS_CHART_POINTS } from './missionAnalysisResultData.js';
import {
  parseProfilingNumber,
  profilingText,
} from '../../../../services/profiling/profilingTypes.js';
import { SUPPRESSED_LINKAGE_CELL } from '../linkage/missionLinkagePrivacy.js';

export const DEFAULT_OUTLIER_SETTINGS = { method: 'iqr', threshold: '3', lower: '', upper: '' };
export const outlierMethodOptions = [
  { value: 'iqr', label: '사분위수 범위 (IQR)' },
  { value: 'zscore', label: '표준점수 (Z-score)' },
  { value: 'range', label: '사용자 지정 범위' },
];
export const getOutlierSettings = settings => ({ ...DEFAULT_OUTLIER_SETTINGS, ...settings });
export function validateOutlierSettings(settings) {
  const config = getOutlierSettings(settings);
  if (!outlierMethodOptions.some(option => option.value === config.method))
    throw new Error('이상값 탐색 방법을 선택해 주세요.');
  if (config.method === 'zscore') {
    const threshold = parseProfilingNumber(config.threshold);
    if (threshold === null || threshold <= 0)
      throw new Error('Z-score 기준은 0보다 큰 숫자로 입력해 주세요.');
  }
  if (config.method === 'range') {
    const lower = parseProfilingNumber(config.lower),
      upper = parseProfilingNumber(config.upper);
    if (lower === null || upper === null)
      throw new Error('사용자 지정 범위의 최솟값과 최댓값을 숫자로 입력해 주세요.');
    if (lower > upper) throw new Error('범위의 최솟값은 최댓값보다 클 수 없습니다.');
  }
  return config;
}
export function outlierConditionLabel(settings) {
  const config = getOutlierSettings(settings);
  if (config.method === 'range') return `사용자 지정 범위 ${config.lower} ~ ${config.upper}`;
  if (config.method === 'zscore') return `Z-score 절댓값 > ${config.threshold}`;
  return 'IQR · 1.5배';
}
export function runOutlierAnalysis(source, column, settings) {
  const config = validateOutlierSettings(settings);
  const columnIndex = source.columns.indexOf(column);
  const values = source.rows
    .map((row, index) => ({
      row: source.analysisRowNumbers?.[index] ?? index + 1,
      originalRow: Number.isInteger(source.rowIds?.[index])
        ? source.rowIds[index] + 1
        : '확인 불가',
      value:
        row[columnIndex] === SUPPRESSED_LINKAGE_CELL || !profilingText(row[columnIndex])
          ? null
          : parseProfilingNumber(row[columnIndex]),
    }))
    .filter(item => item.value !== null);
  const minimum = config.method === 'iqr' ? 4 : config.method === 'zscore' ? 2 : 1;
  if (values.length < minimum)
    throw new Error(
      `${outlierMethodOptions.find(option => option.value === config.method).label} 탐색에는 유효한 숫자 값이 ${minimum}개 이상 필요합니다.`
    );
  let lower, upper;
  if (config.method === 'range') {
    lower = parseProfilingNumber(config.lower);
    upper = parseProfilingNumber(config.upper);
  } else if (config.method === 'zscore') {
    // Scale before calculating population mean/deviation to avoid overflow for large values.
    const scale = values.reduce((max, item) => Math.max(max, Math.abs(item.value)), 1);
    const mean = values.reduce((sum, item) => sum + item.value / scale / values.length, 0);
    const deviation = values.every(item => item.value === values[0].value)
      ? 0
      : Math.sqrt(
          values.reduce((sum, item) => sum + (item.value / scale - mean) ** 2 / values.length, 0)
        );
    const threshold = parseProfilingNumber(config.threshold);
    const scored = values.map(item => ({
      ...item,
      score: deviation === 0 ? 0 : (item.value / scale - mean) / deviation,
    }));
    const rows = scored
      .filter(item => Math.abs(item.score) > threshold)
      .map(item => [item.row, item.originalRow, item.value, item.score]);
    return {
      columns: ['분석 대상 행', '원본 데이터 행', column, 'Z-score'],
      rows: rows.slice(0, 1000),
      truncated: rows.length > 1000,
      rowNumbering: 'analysis-input-before-filters-and-source-before-preprocessing',
      candidateCount: rows.length,
      validCount: values.length,
      chart: {
        kind: 'outlier',
        xLabel: '분석 대상 행',
        yLabel: 'Z-score',
        points: scored.slice(0, MAX_ANALYSIS_CHART_POINTS).map(item => ({
          label: String(item.row),
          value: item.score,
          outlier: Math.abs(item.score) > threshold,
        })),
        totalPoints: values.length,
        bounds: [-threshold, threshold],
      },
    };
  } else {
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
  }
  const rows = values
    .filter(item => item.value < lower || item.value > upper)
    .map(item => [item.row, item.originalRow, item.value, lower, upper]);
  return {
    columns: [
      '분석 대상 행',
      '원본 데이터 행',
      column,
      config.method === 'iqr' ? 'IQR 하한' : '범위 최솟값',
      config.method === 'iqr' ? 'IQR 상한' : '범위 최댓값',
    ],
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
