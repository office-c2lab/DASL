import {
  parseProfilingNumber,
  profilingText,
} from '../../../../services/profiling/profilingTypes.js';
import { SUPPRESSED_ANALYSIS_CELL } from './analysisPrivacy.js';
import { analysisGroupColumns } from './missionAnalysisConditions.js';

export const MAX_ANALYSIS_CHART_POINTS = 200;
export const analysisChartTypes = [
  { value: 'bar', label: '막대그래프' },
  { value: 'horizontal', label: '가로 막대그래프' },
  { value: 'line', label: '선그래프' },
  { value: 'pie', label: '원형그래프' },
  { value: 'scatter', label: '산점도' },
];
export const getAnalysisDefaultChartType = run =>
  run.method && run.method !== 'basic'
    ? 'bar'
    : run.result?.chart?.kind === 'scatter'
      ? 'scatter'
      : run.analysisType === 'regional'
        ? 'horizontal'
        : run.analysisType === 'trend' || run.analysisType === 'outlier'
          ? 'line'
          : 'bar';
export function getAnalysisChartTypeOptions(run) {
  const scatter =
    run.result?.chart?.kind === 'scatter' ||
    getAnalysisNumericColumns(getAnalysisResultTable(run)).length >= 2;
  return analysisChartTypes.map(option => ({
    ...option,
    disabled: option.value === 'scatter' && !scatter,
  }));
}
export function getAnalysisChartSettings(run, settings = run.chartSettings) {
  const defaults = getAnalysisDefaultAxes(run);
  const table = getAnalysisResultTable(run);
  const numeric = getAnalysisNumericColumns(table);
  const chartType = getAnalysisChartTypeOptions(run).some(
    option => option.value === settings?.chartType && !option.disabled
  )
    ? settings.chartType
    : getAnalysisDefaultChartType(run);
  const xColumn =
    settings?.xColumn === 'row' ||
    table.columns.some((_, index) => String(index) === settings?.xColumn)
      ? settings.xColumn
      : defaults.xColumn;
  const yColumn = numeric.some(option => option.value === settings?.yColumn)
    ? settings.yColumn
    : defaults.yColumn;
  const axes =
    chartType === 'scatter' && run.result?.chart?.kind !== 'scatter'
      ? getAnalysisScatterSeries(run, { xColumn, yColumn }).axes
      : { xColumn, yColumn };
  return { chartType, ...axes };
}
export const formatAnalysisValue = value =>
  typeof value === 'number'
    ? value.toLocaleString('ko-KR', { maximumFractionDigits: 4 })
    : profilingText(value);
export function getAnalysisResultTable(run) {
  if (!Array.isArray(run?.result)) return run?.result ?? { columns: [], rows: [] };
  return {
    columns: ['컬럼', '유효 값', '합계', '평균', '최솟값', '최댓값'],
    rows: run.result.map(stat => [
      stat.column,
      stat.count,
      stat.sum ?? null,
      stat.mean,
      stat.min,
      stat.max,
    ]),
  };
}
export function getAnalysisNumericColumns(table) {
  return table.columns.flatMap((column, index) => {
    if (table.groupColumns?.includes(column)) return [];
    const values = table.rows
      .map(row => row[index])
      .filter(value => value !== SUPPRESSED_ANALYSIS_CELL && profilingText(value) !== '');
    return values.length && values.every(value => parseProfilingNumber(value) !== null)
      ? [{ value: String(index), label: column }]
      : [];
  });
}
export function getAnalysisDefaultAxes(run) {
  const table = getAnalysisResultTable(run),
    numeric = getAnalysisNumericColumns(table);
  const dimension =
    (!run.method || run.method === 'basic') &&
    (['distribution', 'trend', 'regional', 'outlier'].includes(run.analysisType) ||
      analysisGroupColumns(run.groupBy).length ||
      Array.isArray(run.result));
  const x = dimension
    ? '0'
    : String(
        table.columns.findIndex(
          (_, index) => !numeric.some(option => option.value === String(index))
        )
      );
  const xColumn = x === '-1' ? 'row' : x;
  return {
    xColumn,
    yColumn:
      numeric.find(
        option => option.value !== xColumn && !(table.groupColumns ?? []).includes(option.label)
      )?.value ??
      numeric.find(option => option.value !== xColumn)?.value ??
      numeric[0]?.value ??
      '',
  };
}
export function getAnalysisChartSeries(run, axes = getAnalysisDefaultAxes(run)) {
  const table = getAnalysisResultTable(run);
  if (!getAnalysisNumericColumns(table).some(option => option.value === axes.yColumn))
    return { points: [], omitted: 0 };
  const rows = table.rows
    .map((row, index) => ({
      label:
        axes.xColumn === 'row'
          ? String(index + 1)
          : table.groupColumns?.length > 1 &&
              table.groupColumns.includes(table.columns[Number(axes.xColumn)])
            ? table.groupColumns
                .map(column => profilingText(row[table.columns.indexOf(column)]) || '빈 값')
                .join(' · ')
            : profilingText(row[Number(axes.xColumn)]) || '빈 값',
      value:
        row[Number(axes.yColumn)] === SUPPRESSED_ANALYSIS_CELL
          ? null
          : parseProfilingNumber(row[Number(axes.yColumn)]),
    }))
    .filter(point => point.value !== null);
  return {
    points: rows.slice(0, MAX_ANALYSIS_CHART_POINTS),
    omitted: Math.max(0, rows.length - MAX_ANALYSIS_CHART_POINTS),
  };
}
export function getAnalysisScatterSeries(run, axes = getAnalysisDefaultAxes(run)) {
  const table = getAnalysisResultTable(run);
  const numeric = getAnalysisNumericColumns(table);
  const yColumn = numeric.some(option => option.value === axes.yColumn)
    ? axes.yColumn
    : numeric[0]?.value;
  const xColumn = numeric.some(option => option.value === axes.xColumn && option.value !== yColumn)
    ? axes.xColumn
    : numeric.find(option => option.value !== yColumn)?.value;
  const effectiveAxes = { xColumn: xColumn ?? '', yColumn: yColumn ?? '' };
  if (!xColumn || !yColumn) return { points: [], omitted: 0, axes: effectiveAxes };
  const values = table.rows.flatMap(row => {
    const pair = [row[Number(xColumn)], row[Number(yColumn)]];
    if (pair.some(value => value === SUPPRESSED_ANALYSIS_CELL || profilingText(value) === ''))
      return [];
    const [x, y] = pair.map(parseProfilingNumber);
    return x === null || y === null ? [] : [{ x, y }];
  });
  return {
    points: values.slice(0, MAX_ANALYSIS_CHART_POINTS),
    omitted: Math.max(0, values.length - MAX_ANALYSIS_CHART_POINTS),
    axes: effectiveAxes,
  };
}
