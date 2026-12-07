import {
  getPreprocessingColumnType,
  isMissingValue,
  convertPreprocessingValue,
} from './missionPreprocessing.js';
import { parseProfilingNumber, profilingText } from '../../../services/profiling/profilingTypes.js';
import { areLinkageTypesCompatible } from './missionLinkageColumns.js';

export const linkageAggregateOptions = [
  { value: 'sum', label: '합계 (SUM)' },
  { value: 'count', label: '개수 (COUNT)' },
  { value: 'countDistinct', label: '고유값 개수 (COUNT DISTINCT)' },
  { value: 'avg', label: '평균 (AVG)' },
  { value: 'min', label: '최솟값 (MIN)' },
  { value: 'max', label: '최댓값 (MAX)' },
];
export const linkageJoinOptions = [
  {
    value: 'inner',
    label: '일치하는 데이터만 사용',
    sql: 'INNER JOIN',
    description: '모든 데이터셋에 공통으로 존재하는 값만 사용합니다.',
  },
  {
    value: 'left',
    label: '기준 데이터 유지',
    sql: 'LEFT JOIN',
    description: '일치하는 값이 없어도 기준 데이터는 유지합니다.',
  },
];
export const getLinkageFunctionSql = fn =>
  fn === 'countDistinct' ? 'COUNT DISTINCT' : fn.toUpperCase();
export const linkageFunctionLabel = fn =>
  linkageAggregateOptions.find(option => option.value === fn)?.label ?? fn;
export const linkageJoinLabel = type =>
  linkageJoinOptions.find(option => option.value === type)?.label ?? type;
const numeric = type => ['integer', 'real'].includes(type);

export function createLinkageConfig(inputs) {
  const [base, ...targets] = inputs;
  if (!base)
    return { datasetIds: [], baseDatasetId: '', keys: [], aggregations: {}, joinType: 'inner' };
  const shared = base.columns.find(column =>
    targets.every(target => target.columns.includes(column))
  );
  const baseColumn = shared ?? base.columns[0] ?? '';
  return {
    datasetIds: inputs.map(input => input.id),
    baseDatasetId: base.id,
    joinType: 'inner',
    keys: [
      {
        id: 'key-1',
        baseColumn,
        targets: Object.fromEntries(
          targets.map(target => [target.id, shared ?? target.columns[0] ?? ''])
        ),
      },
    ],
    aggregations: Object.fromEntries(
      inputs.map((input, index) => {
        const column =
          input.columns.find(
            name => name !== baseColumn && numeric(getPreprocessingColumnType(input, name))
          ) ??
          input.columns.find(name => name !== baseColumn) ??
          input.columns[0] ??
          '';
        const fn = numeric(getPreprocessingColumnType(input, column)) ? 'sum' : 'count';
        return [
          input.id,
          [
            {
              id: `${input.id}-metric-1`,
              column,
              fn,
              alias: `${column} ${fn === 'sum' ? '합계' : '수'} ${index + 1}`,
            },
          ],
        ];
      })
    ),
  };
}

export function changeLinkageBase(config, baseDatasetId) {
  return {
    ...config,
    baseDatasetId,
    keys: config.keys.map(key => {
      const columns = { ...key.targets, [config.baseDatasetId]: key.baseColumn };
      return {
        ...key,
        baseColumn: columns[baseDatasetId] ?? '',
        targets: Object.fromEntries(
          config.datasetIds.filter(id => id !== baseDatasetId).map(id => [id, columns[id] ?? ''])
        ),
      };
    }),
  };
}

function keyValue(value, type) {
  if (isMissingValue(value)) return null;
  if (numeric(type)) {
    const parsed = parseProfilingNumber(value);
    if (parsed === null) throw new Error('연계 기준에 숫자로 변환할 수 없는 값이 있습니다.');
    return parsed;
  }
  if (type === 'date') {
    if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString();
    const text = profilingText(value);
    const match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (!match) throw new Error('날짜 연계 기준은 YYYY-MM-DD 형식으로 전처리해 주세요.');
    const date = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
    return `${convertPreprocessingValue(date, 'date')}T00:00:00.000Z`;
  }
  if (type === 'boolean') {
    if (typeof value === 'boolean') return value;
    const text = profilingText(value).toLowerCase();
    if (['true', 'yes', 'y', '예', '1'].includes(text)) return true;
    if (['false', 'no', 'n', '아니오', '0'].includes(text)) return false;
    throw new Error('논리형 연계 기준에 유효하지 않은 값이 있습니다.');
  }
  return profilingText(value);
}

export function validateLinkageConfig(inputs, config) {
  if (inputs.length < 2 || new Set(inputs.map(input => input.id)).size !== inputs.length)
    throw new Error('서로 다른 데이터셋을 두 개 이상 선택해 주세요.');
  if (
    !config ||
    !Array.isArray(config.datasetIds) ||
    config.datasetIds.length !== inputs.length ||
    new Set(config.datasetIds).size !== inputs.length ||
    inputs.some(input => !config.datasetIds.includes(input.id))
  )
    throw new Error('현재 선택한 데이터셋과 연계 조건의 데이터셋이 다릅니다.');
  const base = inputs.find(input => input.id === config.baseDatasetId);
  if (!base) throw new Error('기준 데이터셋을 선택해 주세요.');
  if (!['inner', 'left'].includes(config.joinType)) throw new Error('연계 방식을 선택해 주세요.');
  if (!config.keys?.length) throw new Error('연계 기준을 하나 이상 설정해 주세요.');
  if (new Set(config.keys.map(key => key.baseColumn)).size !== config.keys.length)
    throw new Error('동일한 기준 컬럼을 중복으로 지정할 수 없습니다.');
  const aliases = new Set(config.keys.map(key => key.baseColumn));
  for (const key of config.keys) {
    const types = [];
    for (const input of inputs) {
      const column = input.id === base.id ? key.baseColumn : key.targets?.[input.id];
      if (!input.columns.includes(column))
        throw new Error(`${input.name}: 연계 기준 컬럼을 선택해 주세요.`);
      const type = getPreprocessingColumnType(input, column);
      if (type === 'mixed')
        throw new Error(`${column}: 혼합 유형은 데이터 유형을 통일한 후 연계해 주세요.`);
      types.push(type);
    }
    if (!areLinkageTypesCompatible(types))
      throw new Error(`${key.baseColumn}: 양쪽 연계 기준 컬럼의 데이터 유형을 맞춰 주세요.`);
  }
  for (const input of inputs) {
    const metrics = config.aggregations?.[input.id];
    if (!metrics?.length) throw new Error(`${input.name}: 집계 조건을 하나 이상 추가해 주세요.`);
    const keys = config.keys.map(key =>
      input.id === base.id ? key.baseColumn : key.targets[input.id]
    );
    if (new Set(keys).size !== keys.length)
      throw new Error(`${input.name}: 동일한 연계 컬럼을 중복 지정할 수 없습니다.`);
    for (const metric of metrics) {
      if (!linkageAggregateOptions.some(option => option.value === metric.fn))
        throw new Error('집계 함수를 선택해 주세요.');
      if (
        metric.column === '__rows__'
          ? metric.fn !== 'count'
          : !input.columns.includes(metric.column)
      )
        throw new Error(`${input.name}: 집계 컬럼을 선택해 주세요.`);
      if (
        !['count', 'countDistinct'].includes(metric.fn) &&
        !numeric(getPreprocessingColumnType(input, metric.column))
      )
        throw new Error(
          `${input.name}: ${linkageFunctionLabel(metric.fn)}는 숫자 컬럼에서 사용할 수 있습니다.`
        );
      const alias = metric.alias?.trim();
      if (!alias) throw new Error('결과 컬럼명을 입력해 주세요.');
      if (alias.length > 100) throw new Error('결과 컬럼명은 100자 이내로 입력해 주세요.');
      if (aliases.has(alias)) throw new Error(`결과 컬럼명 '${alias}'이 중복됩니다.`);
      aliases.add(alias);
    }
  }
  return { base, ordered: [base, ...inputs.filter(input => input.id !== base.id)] };
}

function aggregate(values, fn, type) {
  const present = values.filter(value => !isMissingValue(value));
  if (fn === 'count') return present.length;
  if (fn === 'countDistinct')
    return new Set(
      present.map(value =>
        JSON.stringify(
          type === 'mixed' ? [typeof value, profilingText(value)] : keyValue(value, type)
        )
      )
    ).size;
  if (!present.length) return null;
  const numbers = present.map(parseProfilingNumber);
  if (numbers.includes(null)) throw new Error('집계 대상에 숫자로 변환할 수 없는 값이 있습니다.');
  let result;
  if (fn === 'min') result = numbers.reduce((min, value) => Math.min(min, value), Infinity);
  else if (fn === 'max') result = numbers.reduce((max, value) => Math.max(max, value), -Infinity);
  else
    result = numbers.reduce(
      (sum, value) => sum + (fn === 'avg' ? value / numbers.length : value),
      0
    );
  if (!Number.isFinite(result)) throw new Error('값의 범위가 너무 커서 집계할 수 없습니다.');
  return result;
}

export function runMissionLinkage(inputs, config) {
  const { base, ordered } = validateLinkageConfig(inputs, config);
  const grouped = ordered.map(input => {
    const keyColumns = config.keys.map(key =>
      input.id === base.id ? key.baseColumn : key.targets[input.id]
    );
    const indices = keyColumns.map(column => input.columns.indexOf(column));
    const types = keyColumns.map(column => getPreprocessingColumnType(input, column));
    const metrics = config.aggregations[input.id];
    const groups = new Map();
    input.rows.forEach(row => {
      const values = indices.map((index, position) => keyValue(row[index], types[position]));
      const hasNull = values.some(value => value === null);
      const token = JSON.stringify(values);
      if (!groups.has(token))
        groups.set(token, { values, hasNull, metricValues: metrics.map(() => []), rowCount: 0 });
      const group = groups.get(token);
      group.rowCount++;
      metrics.forEach((metric, index) =>
        group.metricValues[index].push(
          metric.column === '__rows__' ? 1 : row[input.columns.indexOf(metric.column)]
        )
      );
    });
    for (const group of groups.values())
      group.aggregates = metrics.map((metric, index) =>
        aggregate(
          group.metricValues[index],
          metric.fn,
          getPreprocessingColumnType(input, metric.column)
        )
      );
    return { input, keyColumns, groups, metrics };
  });
  const matched = new Set();
  const rows = [];
  const universe = new Set();
  grouped.forEach(({ input, groups }) =>
    groups.forEach((group, token) => universe.add(group.hasNull ? `${input.id}:${token}` : token))
  );
  for (const [token, group] of grouped[0].groups) {
    const matches = grouped.map(({ groups }, index) =>
      index === 0 ? group : group.hasNull ? null : groups.get(token)
    );
    const complete = !group.hasNull && matches.every(Boolean);
    if (complete) matched.add(token);
    if (config.joinType === 'inner' && !complete) continue;
    rows.push([
      ...group.values,
      ...grouped.flatMap(
        ({ metrics }, index) => matches[index]?.aggregates ?? metrics.map(() => null)
      ),
    ]);
  }
  return {
    columns: [
      ...config.keys.map(key => key.baseColumn),
      ...grouped.flatMap(({ metrics }) => metrics.map(metric => metric.alias.trim())),
    ],
    rows,
    columnTypes: Object.fromEntries([
      ...config.keys.map(key => [key.baseColumn, getPreprocessingColumnType(base, key.baseColumn)]),
      ...grouped.flatMap(({ input, metrics }) =>
        metrics.map(metric => [
          metric.alias.trim(),
          ['count', 'countDistinct'].includes(metric.fn)
            ? 'integer'
            : metric.fn === 'avg'
              ? 'real'
              : getPreprocessingColumnType(input, metric.column),
        ])
      ),
    ]),
    matchedGroups: matched.size,
    unmatchedGroups: universe.size - matched.size,
    sources: grouped.map(({ input, keyColumns, groups, metrics }) => ({
      id: input.id,
      name: input.name,
      versionId: input.versionId,
      fingerprint: input.fingerprint,
      inputRows: input.rows.length,
      groupCount: groups.size,
      keyColumns,
      matchedGroups: [...groups.keys()].filter(
        token => matched.has(token) && !groups.get(token).hasNull
      ).length,
      unmatchedGroups: [...groups.keys()].filter(
        token => !matched.has(token) || groups.get(token).hasNull
      ).length,
      missingKeyGroups: [...groups.values()].filter(group => group.hasNull).length,
      aggregations: structuredClone(metrics),
    })),
  };
}

export function getLinkageBasicStatistics(result) {
  return result.columns.map((column, index) => {
    const values = result.rows.map(row => row[index]);
    const present = values.filter(value => !isMissingValue(value));
    const numbers = present.map(parseProfilingNumber);
    const isNumeric =
      numbers.length > 0 &&
      !numbers.includes(null) &&
      (result.columnTypes
        ? numeric(result.columnTypes[column])
        : present.every(value => typeof value === 'number'));
    return {
      column,
      count: present.length,
      missing: values.length - present.length,
      min: isNumeric ? numbers.reduce((min, value) => Math.min(min, value), Infinity) : null,
      max: isNumeric ? numbers.reduce((max, value) => Math.max(max, value), -Infinity) : null,
      mean: isNumeric ? numbers.reduce((sum, value) => sum + value / numbers.length, 0) : null,
    };
  });
}
