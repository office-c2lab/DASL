import { getRegionalColumnError } from './missionRegionalAnalysis.js';
import { parseDataDate } from '../../../../services/profiling/parseDataDate.js';
import {
  parseProfilingNumber,
  profilingText,
} from '../../../../services/profiling/profilingTypes.js';
import {
  getLinkageColumnRestriction,
  isPersonalLinkageInput,
  MINIMUM_LINKAGE_GROUP_SIZE,
  SUPPRESSED_LINKAGE_CELL,
} from '../linkage/missionLinkagePrivacy.js';
import { linkageAggregateOptions } from '../linkage/missionLinkageEngine.js';

export const analysisColumnType = (source, column) =>
  source.types?.[column] ?? source.columnTypes?.[column] ?? 'text';
export const analysisColumns = target =>
  (target?.source.columns ?? []).filter(
    column => !getLinkageColumnRestriction(target.source, column)
  );
export const analysisPeriodColumns = target =>
  analysisColumns(target).filter(
    column =>
      /연도|년도|년월|날짜|일자|일시|year|date|month/i.test(column) ||
      analysisColumnType(target.source, column) === 'date'
  );
export const analysisGroupColumns = groupBy =>
  Array.isArray(groupBy) ? groupBy : groupBy ? [groupBy] : [];
export const analysisGrouping = (type, groupBy, dimension) =>
  type === 'basic' ? analysisGroupColumns(groupBy) : [dimension, ...analysisGroupColumns(groupBy)];

export function validateAnalysisMetricSettings(target, type, groupBy, dimension, metrics) {
  if (type !== 'basic' && !analysisColumns(target).includes(dimension))
    throw new Error('분석 기준 컬럼을 선택해 주세요.');
  if (type === 'trend' && !analysisPeriodColumns(target).includes(dimension))
    throw new Error('기간 기준은 연도·날짜 컬럼을 선택해 주세요.');
  if (type === 'regional') {
    const reason = getRegionalColumnError(target.source, dimension);
    if (reason) throw new Error(reason);
  }
  validateAnalysisAggregations(target, analysisGrouping(type, groupBy, dimension), metrics);
}
export const analysisFilterOptions = (source, column) => [
  { value: 'eq', label: '같음 (=)' },
  { value: 'ne', label: '같지 않음 (≠)' },
  ...(['integer', 'real', 'date'].includes(analysisColumnType(source, column))
    ? [
        { value: 'gt', label: '초과 (>)' },
        { value: 'gte', label: '이상 (≥)' },
        { value: 'lt', label: '미만 (<)' },
        { value: 'lte', label: '이하 (≤)' },
      ]
    : analysisColumnType(source, column) !== 'boolean'
      ? [{ value: 'contains', label: '포함' }]
      : []),
  { value: 'empty', label: '결측값' },
  { value: 'notEmpty', label: '결측값 아님' },
];
export const filterNeedsValue = operator => !['empty', 'notEmpty'].includes(operator);
const present = value => value !== SUPPRESSED_LINKAGE_CELL && profilingText(value) !== '';
function comparable(value, type) {
  if (['integer', 'real'].includes(type)) {
    const number = parseProfilingNumber(value);
    if (number === null) throw new Error('필터 조건 값은 숫자로 입력해 주세요.');
    return number;
  }
  if (type === 'date') {
    const date = parseDataDate(value);
    if (date === null) throw new Error('필터 조건 값은 유효한 날짜로 입력해 주세요.');
    return date;
  }
  if (type === 'boolean') {
    const text = profilingText(value).toLowerCase();
    if (['true', 'yes', 'y', '예', '1'].includes(text)) return true;
    if (['false', 'no', 'n', '아니오', '0'].includes(text)) return false;
    throw new Error('필터 조건 값은 true/false, 예/아니오 또는 1/0으로 입력해 주세요.');
  }
  return profilingText(value);
}
export function validateAnalysisFilters(target, filters = []) {
  const allowed = analysisColumns(target);
  for (const filter of filters) {
    if (!allowed.includes(filter.column)) throw new Error('필터 대상 컬럼을 선택해 주세요.');
    if (
      !analysisFilterOptions(target.source, filter.column).some(
        option => option.value === filter.operator
      )
    )
      throw new Error('컬럼 유형에 맞는 필터 조건을 선택해 주세요.');
    if (filterNeedsValue(filter.operator)) {
      if (!profilingText(filter.value)) throw new Error('필터 조건 값을 입력해 주세요.');
      comparable(filter.value, analysisColumnType(target.source, filter.column));
    }
  }
}
export function applyAnalysisFilters(target, filters = []) {
  validateAnalysisFilters(target, filters);
  if (!filters.length) return target;
  const { source } = target;
  const conditions = filters.map(filter => ({
    ...filter,
    index: source.columns.indexOf(filter.column),
    type: analysisColumnType(source, filter.column),
    expected: filterNeedsValue(filter.operator)
      ? comparable(filter.value, analysisColumnType(source, filter.column))
      : null,
  }));
  const indices = source.rows.flatMap((row, index) =>
    conditions.every(condition => {
      const raw = row[condition.index];
      if (raw === SUPPRESSED_LINKAGE_CELL) return false;
      if (condition.operator === 'empty') return !present(raw);
      if (condition.operator === 'notEmpty') return present(raw);
      if (!present(raw)) return false;
      let value;
      try {
        value = comparable(raw, condition.type);
      } catch {
        return false;
      }
      const other = condition.expected;
      return {
        eq: () => value === other,
        ne: () => value !== other,
        gt: () => value > other,
        gte: () => value >= other,
        lt: () => value < other,
        lte: () => value <= other,
        contains: () => String(value).includes(other),
      }[condition.operator]();
    })
      ? [index]
      : []
  );
  return {
    ...target,
    source: {
      ...source,
      rows: indices.map(index => source.rows[index]),
      analysisRowNumbers: indices.map(index => source.analysisRowNumbers?.[index] ?? index + 1),
      ...(source.rowIds ? { rowIds: indices.map(index => source.rowIds[index]) } : {}),
    },
  };
}
export function analysisMetricOptions(source, column) {
  return linkageAggregateOptions.filter(option =>
    column === '*'
      ? option.value === 'count'
      : ['integer', 'real'].includes(analysisColumnType(source, column)) ||
        ['count', 'countDistinct'].includes(option.value)
  );
}
export function analysisMetricName(metric) {
  const label =
    linkageAggregateOptions.find(option => option.value === metric.fn)?.label.split(' (')[0] ?? '';
  return `${metric.column === '*' ? '전체 행' : metric.column || '컬럼'} ${label}`.trim();
}
export function validateAnalysisAggregations(target, groupBy, metrics) {
  const allowed = analysisColumns(target);
  const groups = analysisGroupColumns(groupBy);
  if (groups.some(column => !allowed.includes(column)))
    throw new Error('그룹 기준 컬럼을 선택해 주세요.');
  if (new Set(groups).size !== groups.length)
    throw new Error('그룹 기준 컬럼은 중복해서 선택할 수 없습니다.');
  if (!metrics.length) throw new Error('집계 조건을 추가해 주세요.');
  const names = metrics.map(metric => metric.name?.trim() || analysisMetricName(metric));
  if (new Set(names).size !== names.length || groups.some(column => names.includes(column)))
    throw new Error('결과 이름은 그룹 기준과 다른 고유한 이름으로 입력해 주세요.');
  metrics.forEach(metric => {
    if (metric.column !== '*' && !allowed.includes(metric.column))
      throw new Error('집계 대상 컬럼을 선택해 주세요.');
    if (
      !analysisMetricOptions(target.source, metric.column).some(
        option => option.value === metric.fn
      )
    )
      throw new Error('대상 컬럼에 사용할 수 있는 집계 함수를 선택해 주세요.');
  });
}
export function runAnalysisAggregations(target, groupBy, metrics, { maxRows = 1000 } = {}) {
  validateAnalysisAggregations(target, groupBy, metrics);
  const { source } = target;
  const groupColumns = analysisGroupColumns(groupBy);
  const groupIndices = groupColumns.map(column => source.columns.indexOf(column));
  const groups = new Map(groupColumns.length ? [] : [['all', { keys: [], rows: [] }]]);
  for (const row of source.rows) {
    const values = groupIndices.map(index => row[index]);
    if (values.includes(SUPPRESSED_LINKAGE_CELL)) continue;
    const key = groupColumns.length
      ? JSON.stringify(
          values.map((value, index) =>
            present(value)
              ? comparable(value, analysisColumnType(source, groupColumns[index]))
              : null
          )
        )
      : 'all';
    if (!groups.has(key)) groups.set(key, { keys: values, rows: [] });
    groups.get(key).rows.push(row);
  }
  const personal = target.kind === 'preprocessed' && isPersonalLinkageInput(source);
  const rows = [...groups.values()].map(group => [
    ...group.keys.map(value => value ?? ''),
    ...metrics.map(metric => {
      const index = source.columns.indexOf(metric.column);
      const raw =
        metric.column === '*' ? group.rows.map(() => 1) : group.rows.map(row => row[index]);
      // Existing suppressed cells remain protected under further aggregation.
      if (raw.includes(SUPPRESSED_LINKAGE_CELL)) return SUPPRESSED_LINKAGE_CELL;
      const values = raw.filter(present);
      if (personal && values.length < MINIMUM_LINKAGE_GROUP_SIZE) return SUPPRESSED_LINKAGE_CELL;
      if (metric.fn === 'count') return values.length;
      if (metric.fn === 'countDistinct')
        return new Set(
          values.map(value =>
            JSON.stringify(comparable(value, analysisColumnType(source, metric.column)))
          )
        ).size;
      if (!values.length) return null;
      const numbers = values.map(parseProfilingNumber);
      if (numbers.includes(null)) throw new Error('집계 대상에 유효하지 않은 숫자가 있습니다.');
      const result =
        metric.fn === 'min'
          ? numbers.reduce((a, b) => Math.min(a, b), Infinity)
          : metric.fn === 'max'
            ? numbers.reduce((a, b) => Math.max(a, b), -Infinity)
            : numbers.reduce(
                (sum, value) => sum + value / (metric.fn === 'avg' ? numbers.length : 1),
                0
              );
      if (!Number.isFinite(result)) throw new Error('값의 범위가 너무 커서 집계할 수 없습니다.');
      return result;
    }),
  ]);
  return {
    columns: [
      ...groupColumns,
      ...metrics.map(metric => metric.name?.trim() || analysisMetricName(metric)),
    ],
    ...(groupColumns.length > 1 ? { groupColumns } : {}),
    rows: rows.slice(0, maxRows),
    truncated: rows.length > maxRows,
  };
}
