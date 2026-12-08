import { parseDataDate } from '../../../../services/profiling/parseDataDate.js';
import {
  getLinkageColumnRestriction,
  isPersonalLinkageInput,
  protectLinkageGroup,
  LINKAGE_PRIVACY_VERSION,
  MINIMUM_LINKAGE_GROUP_SIZE,
  SUPPRESSED_LINKAGE_CELL,
} from './missionLinkagePrivacy.js';
import {
  getPreprocessingColumnType,
  isMissingValue,
} from '../preprocessing/missionPreprocessing.js';
import {
  parseProfilingNumber,
  profilingText,
} from '../../../../services/profiling/profilingTypes.js';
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

export function getLinkageMetricAlias(metric) {
  if (!metric.column || !metric.fn) return '';
  const column = metric.column === '__rows__' ? '전체 행' : metric.column;
  const suffix = {
    sum: '합계',
    avg: '평균',
    count: '개수',
    countDistinct: '종류 수',
    min: '최솟값',
    max: '최댓값',
  }[metric.fn];
  return `${column} ${suffix ?? ''}`.trim();
}

export function updateLinkageMetric(metric, changes) {
  const next = { ...metric, ...changes };
  // Legacy saved aliases are treated as deliberately named and preserved.
  if (!Object.hasOwn(changes, 'alias') && metric.aliasEdited === false)
    next.alias = getLinkageMetricAlias(next);
  return next;
}

export function describeLinkageMetric(metric, keys) {
  if (!metric.fn || !metric.column) return '대상 컬럼과 계산 방법을 선택해 주세요.';
  const action = {
    sum: `${metric.column}의 합계를 계산합니다`,
    avg: `${metric.column}의 평균을 계산합니다`,
    count: `${metric.column}에서 빈 값을 제외한 개수를 계산합니다`,
    countDistinct: `${metric.column}에서 빈 값과 중복을 제외한 종류 수를 계산합니다`,
    min: `${metric.column}의 최솟값을 계산합니다`,
    max: `${metric.column}의 최댓값을 계산합니다`,
  }[metric.fn];
  return `${keys.join(' · ') || '선택한 기준'}별 ${metric.column === '__rows__' ? '전체 데이터 행의 개수를 계산합니다' : action}.`;
}

export function getLinkageKeyErrors(inputs, config, { inspectRows = false } = {}) {
  const errors = (config.keys ?? []).map((key, index) => {
    const types = [];
    for (const input of inputs) {
      const column = input.id === config.baseDatasetId ? key.baseColumn : key.targets?.[input.id];
      if (!input.columns.includes(column)) return `${input.name}: 연결 기준 컬럼을 선택해 주세요.`;
      const restriction = getLinkageColumnRestriction(input, column);
      if (restriction) return `${input.name} · ${column}: ${restriction}`;
      const duplicate = config.keys.some(
        (other, position) =>
          position !== index &&
          (input.id === config.baseDatasetId ? other.baseColumn : other.targets?.[input.id]) ===
            column
      );
      if (duplicate) return `${input.name}: 동일한 연결 기준 컬럼을 중복 지정할 수 없습니다.`;
      const type = getPreprocessingColumnType(input, column);
      if (type === 'mixed') return `${column}: 혼합 유형은 데이터 유형을 통일한 후 연계해 주세요.`;
      types.push(type);
    }
    return areLinkageTypesCompatible(types)
      ? ''
      : `${key.baseColumn}: 양쪽 연계 기준 컬럼의 데이터 유형을 맞춰 주세요.`;
  });
  if (inspectRows && errors.every(error => !error) && errors.length) {
    for (const input of inputs.filter(isPersonalLinkageInput)) {
      try {
        const columns = config.keys.map(key =>
          input.id === config.baseDatasetId ? key.baseColumn : key.targets?.[input.id]
        );
        const tokens = input.rows.map(row =>
          JSON.stringify(
            columns.map(column =>
              keyValue(
                row[input.columns.indexOf(column)],
                getPreprocessingColumnType(input, column)
              )
            )
          )
        );
        if (tokens.length && new Set(tokens).size === tokens.length)
          errors[0] = `${input.name}: 개인 단위 직접 연계는 허용되지 않습니다. 개인을 구분하지 않는 집계 기준을 선택해 주세요.`;
      } catch (cause) {
        errors[0] = cause.message;
      }
    }
  }
  return errors;
}

export function createLinkageConfig(inputs) {
  const [base, ...targets] = inputs;
  if (!base)
    return { datasetIds: [], baseDatasetId: '', keys: [], aggregations: {}, joinType: 'inner' };
  const shared = base.columns.find(
    column =>
      !getLinkageColumnRestriction(base, column) &&
      targets.every(
        target =>
          target.columns.includes(column) &&
          !getLinkageColumnRestriction(target, column) &&
          areLinkageTypesCompatible([
            getPreprocessingColumnType(base, column),
            getPreprocessingColumnType(target, column),
          ])
      )
  );
  const baseColumn =
    shared ??
    base.columns.find(
      column =>
        !getLinkageColumnRestriction(base, column) &&
        getPreprocessingColumnType(base, column) !== 'mixed'
    ) ??
    '';
  return {
    datasetIds: inputs.map(input => input.id),
    baseDatasetId: base.id,
    joinType: 'inner',
    keys: [
      {
        id: 'key-1',
        baseColumn,
        targets: Object.fromEntries(targets.map(target => [target.id, shared ?? ''])),
      },
    ],
    aggregations: Object.fromEntries(
      inputs.map(input => [
        input.id,
        [
          {
            id: `${input.id}-metric-1`,
            column: '',
            fn: '',
            alias: '',
            aliasEdited: false,
          },
        ],
      ])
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
    const timestamp = parseDataDate(value);
    if (timestamp === null) throw new Error('날짜 연계 기준에 유효하지 않은 값이 있습니다.');
    return new Date(timestamp).toISOString();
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

export function validateLinkageConfig(inputs, config, { inspectRows = true } = {}) {
  if (inputs.length < 1 || new Set(inputs.map(input => input.id)).size !== inputs.length)
    throw new Error('전처리 완료 데이터셋을 하나 이상 선택해 주세요.');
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
  const keyErrors = getLinkageKeyErrors(inputs, config, { inspectRows });
  const keyError = keyErrors.find(Boolean);
  if (keyError) throw new Error(keyError);
  const aliases = new Set(config.keys.map(key => key.baseColumn));
  for (const input of inputs) {
    const metrics = config.aggregations?.[input.id];
    if (!metrics?.length) throw new Error(`${input.name}: 집계 조건을 하나 이상 추가해 주세요.`);
    const keys = config.keys.map(key =>
      input.id === base.id ? key.baseColumn : key.targets[input.id]
    );
    if (new Set(keys).size !== keys.length)
      throw new Error(`${input.name}: 동일한 연계 컬럼을 중복 지정할 수 없습니다.`);
    for (const metric of metrics) {
      if (metric.column !== '__rows__' && getLinkageColumnRestriction(input, metric.column))
        throw new Error(
          `${input.name} · ${metric.column}: ${getLinkageColumnRestriction(input, metric.column)}`
        );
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
  const present = values.filter(
    value => !isMissingValue(value) && value !== SUPPRESSED_LINKAGE_CELL
  );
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

function calculateLinkage(inputs, config, protect = true) {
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
    if (
      isPersonalLinkageInput(input) &&
      groups.size &&
      [...groups.values()].every(group => group.rowCount === 1)
    )
      throw new Error(
        `${input.name}: 개인 단위 직접 연계는 허용되지 않습니다. 개인을 구분하지 않는 집계 기준을 선택해 주세요.`
      );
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
    const complete = grouped.length === 1 || (!group.hasNull && matches.every(Boolean));
    if (complete) matched.add(token);
    if (config.joinType === 'inner' && !complete) continue;
    rows.push([
      ...group.values,
      ...grouped.flatMap(({ metrics }, index) =>
        matches[index]
          ? protect
            ? protectLinkageGroup(matches[index], metrics)
            : matches[index].aggregates
          : metrics.map(() => null)
      ),
    ]);
  }
  return {
    privacyVersion: protect ? LINKAGE_PRIVACY_VERSION : null,
    minimumGroupSize: protect ? MINIMUM_LINKAGE_GROUP_SIZE : null,
    suppressedCells: rows.reduce(
      (sum, row) => sum + row.filter(value => value === SUPPRESSED_LINKAGE_CELL).length,
      0
    ),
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
        token => matched.has(token) && (grouped.length === 1 || !groups.get(token).hasNull)
      ).length,
      unmatchedGroups: [...groups.keys()].filter(
        token => !matched.has(token) || (grouped.length > 1 && groups.get(token).hasNull)
      ).length,
      missingKeyGroups: [...groups.values()].filter(group => group.hasNull).length,
      aggregations: structuredClone(metrics),
    })),
  };
}

export function runMissionLinkage(inputs, config) {
  return calculateLinkage(inputs, config, true);
}

// Pure arithmetic for synthetic teaching examples, never for saved mission results.
export function calculateLinkageExample(inputs, config) {
  return calculateLinkage(inputs, config, false);
}

export function getLinkageBasicStatistics(result) {
  return result.columns.map((column, index) => {
    const values = result.rows.map(row => row[index]);
    const present = values.filter(
      value => !isMissingValue(value) && value !== SUPPRESSED_LINKAGE_CELL
    );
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
      missing: values.filter(isMissingValue).length,
      suppressed: values.filter(value => value === SUPPRESSED_LINKAGE_CELL).length,
      min: isNumeric ? numbers.reduce((min, value) => Math.min(min, value), Infinity) : null,
      max: isNumeric ? numbers.reduce((max, value) => Math.max(max, value), -Infinity) : null,
      mean: isNumeric ? numbers.reduce((sum, value) => sum + value / numbers.length, 0) : null,
    };
  });
}

export function compareLinkageMetrics(result, keyCount, first, second) {
  const left = result.columns.indexOf(first);
  const right = result.columns.indexOf(second);
  return result.rows.map(row => {
    const a = row[left];
    const b = row[right];
    const suppressed = a === SUPPRESSED_LINKAGE_CELL || b === SUPPRESSED_LINKAGE_CELL;
    const valid = typeof a === 'number' && typeof b === 'number' && first !== second;
    return {
      key: row
        .slice(0, keyCount)
        .map(value => value ?? '빈 값')
        .join(' · '),
      first: a,
      second: b,
      difference: suppressed
        ? SUPPRESSED_LINKAGE_CELL
        : valid && Number.isFinite(b - a)
          ? b - a
          : null,
      ratio: suppressed
        ? SUPPRESSED_LINKAGE_CELL
        : valid && a !== 0 && Number.isFinite(b / a)
          ? b / a
          : null,
    };
  });
}
