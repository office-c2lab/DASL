import { addRegionalGaps, getRegionalColumnError } from './missionRegionalAnalysis.js';
import { MAX_ANALYSIS_CHART_POINTS } from './missionAnalysisResultData.js';
import { runOutlierAnalysis } from './missionOutlierAnalysis.js';
import {
  applyAnalysisFilters,
  analysisGrouping,
  runAnalysisAggregations,
  validateAnalysisMetricSettings,
} from './missionAnalysisConditions.js';
import { buildColumnDistribution } from '../../../../services/profiling/distribution.js';
import {
  parseProfilingNumber,
  profilingText,
} from '../../../../services/profiling/profilingTypes.js';
import {
  getLinkageColumnRestriction,
  isPersonalLinkageInput,
  SUPPRESSED_LINKAGE_CELL,
} from '../linkage/missionLinkagePrivacy.js';
import { getAnalysisColumns, runMissionAnalysis } from './missionAnalysis.js';

export const noCodeAnalysisTypes = [
  {
    id: 'query',
    label: '데이터 조회',
    description: '데이터 조회 및 조건별 추출',
    help: '조회할 컬럼을 여러 개 선택하여 최대 1,000행까지 조회합니다.',
  },
  {
    id: 'basic',
    label: '기본 집계',
    description: '합계, 평균, 개수 등 통계 계산',
    help: '숫자 컬럼의 합계·평균·개수와 최솟값·최댓값을 확인합니다.',
  },
  {
    id: 'distribution',
    label: '데이터 분포',
    description: '데이터 값의 분포 및 빈도 확인',
    help: '문자 값의 빈도 또는 숫자 구간별 분포를 확인합니다.',
  },
  {
    id: 'trend',
    label: '기간별 추이',
    description: '시간에 따른 데이터 변화 분석',
    help: '기간별로 숫자 지표의 합계와 평균을 비교합니다. 기준 시점과 단위를 확인해 주세요.',
  },
  {
    id: 'regional',
    label: '지역별 비교 및 격차',
    description: '지역별 지표의 차이 비교',
    help: '지역별 합계·평균과 전체 평균의 차이를 비교합니다.',
  },
  {
    id: 'correlation',
    label: '교차분석',
    description: '서로 다른 지표 간 관계 분석',
    help: '두 숫자 지표의 피어슨 상관계수를 계산합니다. 상관관계가 인과관계를 의미하지는 않습니다.',
  },
  {
    id: 'outlier',
    label: '이상값 탐색',
    description: '일반적인 범위를 벗어난 값 탐색',
    help: 'IQR, Z-score 또는 사용자 지정 범위로 이상값을 확인합니다. 이상값을 자동으로 제거하지 않습니다.',
  },
];
export const noCodeAnalysisLabel = type =>
  noCodeAnalysisTypes.find(item => item.id === type)?.label ?? '기본 집계';
export const noCodeColumns = target =>
  (target?.source.columns ?? []).filter(
    column => !getLinkageColumnRestriction(target.source, column)
  );
const isPresent = value => value !== SUPPRESSED_LINKAGE_CELL && profilingText(value) !== '';
export function getNoCodeQueryColumns(target, selectedColumns) {
  if (!target?.source) throw new Error('분석 대상 데이터셋을 선택해 주세요.');
  if (target.kind === 'preprocessed' && isPersonalLinkageInput(target.source))
    throw new Error('개인 단위 데이터는 집계한 연계 데이터셋을 선택해 조회해 주세요.');
  const columns = noCodeColumns(target);
  if (!columns.length)
    throw new Error('조회할 수 있는 컬럼이 없습니다. 컬럼 역할과 보안 분류를 확인해 주세요.');
  if (selectedColumns !== undefined) {
    if (!selectedColumns.length) throw new Error('조회할 컬럼을 하나 이상 선택해 주세요.');
    if (
      new Set(selectedColumns).size !== selectedColumns.length ||
      selectedColumns.some(column => !columns.includes(column))
    )
      throw new Error('조회할 수 있는 컬럼을 중복 없이 선택해 주세요.');
    return selectedColumns;
  }
  return columns;
}
function output(columns, rows) {
  return { columns, rows: rows.slice(0, 1000), truncated: rows.length > 1000 };
}

export function runMissionNoCodeAnalysis(
  target,
  {
    type = 'basic',
    columns,
    dimension = '',
    groupBy = '',
    aggregations,
    filters = [],
    outlierSettings,
  }
) {
  target = applyAnalysisFilters(
    {
      ...target,
      source: {
        ...target.source,
        analysisRowNumbers: target.source.rows.map((_, index) => index + 1),
      },
    },
    filters
  );
  if (type === 'query') {
    const selected = getNoCodeQueryColumns(target, columns);
    const indices = selected.map(column => target.source.columns.indexOf(column));
    return {
      columns: [...selected],
      rows: target.source.rows.slice(0, 1000).map(row => indices.map(index => row[index])),
      truncated: target.source.rows.length > 1000,
      totalRows: target.source.rows.length,
    };
  }
  if (type === 'basic' && aggregations) {
    validateAnalysisMetricSettings(target, type, groupBy, dimension, aggregations);
    return runAnalysisAggregations(target, groupBy, aggregations);
  }
  const numeric = getAnalysisColumns(target);
  const allowed = noCodeColumns(target);
  if (!noCodeAnalysisTypes.some(item => item.id === type))
    throw new Error('분석 유형을 선택해 주세요.');
  if (type === 'basic')
    return runMissionAnalysis(target, columns ?? []).map(stat => {
      const index = target.source.columns.indexOf(stat.column);
      const values = target.source.rows
        .map(row => row[index])
        .filter(isPresent)
        .map(parseProfilingNumber)
        .filter(value => value !== null);
      return {
        ...stat,
        sum:
          stat.mean === SUPPRESSED_LINKAGE_CELL
            ? SUPPRESSED_LINKAGE_CELL
            : values.length
              ? values.reduce((sum, value) => sum + value, 0)
              : null,
      };
    });
  if (target.kind === 'preprocessed' && isPersonalLinkageInput(target.source))
    throw new Error('개인 단위 데이터는 집계한 연계 데이터셋을 선택해 분석해 주세요.');
  if (['trend', 'regional'].includes(type) && aggregations) {
    validateAnalysisMetricSettings(target, type, groupBy, dimension, aggregations);
    const result = runAnalysisAggregations(
      target,
      analysisGrouping(type, groupBy, dimension),
      aggregations,
      {
        maxRows: type === 'regional' ? Infinity : 1000,
      }
    );
    if (type === 'trend')
      result.rows.sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'ko', { numeric: true }));
    else
      result.rows.sort((a, b) =>
        typeof a[result.groupColumns?.length ?? 1] === 'number' &&
        typeof b[result.groupColumns?.length ?? 1] === 'number'
          ? b[result.groupColumns?.length ?? 1] - a[result.groupColumns?.length ?? 1]
          : 0
      );
    return type === 'regional' ? addRegionalGaps(result) : result;
  }
  const count = type === 'correlation' ? 2 : 1;
  if (
    !columns ||
    columns.length !== count ||
    new Set(columns).size !== count ||
    columns.some(column => !(type === 'distribution' ? allowed : numeric).includes(column))
  )
    throw new Error('분석 유형에 맞는 컬럼을 선택해 주세요.');
  const { source } = target;
  const indices = columns.map(column => source.columns.indexOf(column));
  if (type === 'distribution') {
    const values = source.rows.map(row => row[indices[0]]).filter(isPresent);
    if (!values.length) throw new Error('분포를 확인할 값이 없습니다.');
    const frequencies = new Map();
    for (const value of values) {
      const text = profilingText(value);
      frequencies.set(text, (frequencies.get(text) ?? 0) + 1);
    }
    const distribution = buildColumnDistribution({
      frequencies,
      numericValues: values.map(parseProfilingNumber).filter(value => value !== null),
      isNumeric: numeric.includes(columns[0]),
      totalCount: source.rows.length,
      missingCount: source.rows.length - values.length,
    });
    return output(
      ['값·구간', '빈도'],
      distribution.data.map(item => [item.label, item.count])
    );
  }
  if (type === 'correlation') {
    const pairs = source.rows
      .map(row =>
        indices.map(index => (isPresent(row[index]) ? parseProfilingNumber(row[index]) : null))
      )
      .filter(pair => pair.every(value => value !== null));
    if (pairs.length < 2) throw new Error('교차분석에는 유효한 값의 쌍이 2개 이상 필요합니다.');
    const means = [0, 1].map(index =>
      pairs.reduce((sum, pair) => sum + pair[index] / pairs.length, 0)
    );
    const dx = pairs.map(pair => pair[0] - means[0]);
    const dy = pairs.map(pair => pair[1] - means[1]);
    const sx = dx.reduce((total, value) => Math.hypot(total, value), 0),
      sy = dy.reduce((total, value) => Math.hypot(total, value), 0);
    if (!sx || !sy || !Number.isFinite(sx) || !Number.isFinite(sy))
      throw new Error('값이 모두 같거나 수치 범위가 커서 상관계수를 계산할 수 없습니다.');
    const r = dx.reduce((sum, x, index) => sum + (x / sx) * (dy[index] / sy), 0);
    return {
      ...output(
        ['지표 X', '지표 Y', '유효 쌍', '상관계수'],
        [[columns[0], columns[1], pairs.length, Math.min(1, Math.max(-1, r))]]
      ),
      chart: {
        kind: 'scatter',
        xLabel: columns[0],
        yLabel: columns[1],
        points: pairs.slice(0, MAX_ANALYSIS_CHART_POINTS).map(([x, y]) => ({ x, y })),
        totalPoints: pairs.length,
      },
    };
  }
  if (type === 'outlier') return runOutlierAnalysis(source, columns[0], outlierSettings);
  if (!allowed.includes(dimension)) throw new Error('비교 기준 컬럼을 선택해 주세요.');
  if (
    type === 'trend' &&
    !(
      /연도|년도|년월|날짜|일자|일시|year|date|month/i.test(dimension) ||
      (source.types?.[dimension] ?? source.columnTypes?.[dimension]) === 'date'
    )
  )
    throw new Error('기간별 추이의 기준은 연도·날짜 컬럼을 선택해 주세요.');
  if (type === 'regional') {
    const reason = getRegionalColumnError(source, dimension);
    if (reason) throw new Error(reason);
  }
  const dimensionIndex = source.columns.indexOf(dimension);
  const groups = new Map();
  const all = [];
  for (const row of source.rows) {
    const value = isPresent(row[indices[0]]) ? parseProfilingNumber(row[indices[0]]) : null;
    if (value === null || !isPresent(row[dimensionIndex])) continue;
    const key = profilingText(row[dimensionIndex]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(value);
    all.push(value);
  }
  if (!all.length) throw new Error('비교할 유효한 값이 없습니다.');
  const mean = all.reduce((sum, value) => sum + value / all.length, 0);
  const rows = [...groups].map(([key, values]) => [
    key,
    values.length,
    values.reduce((sum, value) => sum + value, 0),
    values.reduce((sum, value) => sum + value / values.length, 0),
  ]);
  if (type === 'trend')
    rows.sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'ko', { numeric: true }));
  else rows.sort((a, b) => b[3] - a[3]);
  return type === 'trend'
    ? output([dimension, '유효 값', '합계', '평균'], rows)
    : output(
        [dimension, '유효 값', '합계', '평균', '전체 평균과 차이'],
        rows.map(row => [...row, row[3] - mean])
      );
}
