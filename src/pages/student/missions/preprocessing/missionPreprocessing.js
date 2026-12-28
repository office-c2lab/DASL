import { parseDataDate } from '../../../../services/profiling/parseDataDate.js';
import {
  parseProfilingNumber,
  profilingText,
  detectColumnType,
} from '../../../../services/profiling/profilingTypes.js';
import { getQualityEvidence } from '../profiling/missionReviewEvidence.js';
import { ANALYSIS_REVIEW_COLUMN, ANALYSIS_REVIEW_CHECK } from '../profiling/missionReviewScope.js';
import { getCurrentGovernanceReview } from '../governance/missionGovernance.js';
import { isSourceSensitivity } from '../profiling/missionSensitivity.js';

export const preprocessingTools = [
  {
    value: 'role',
    label: '컬럼 역할 설정',
    description: '분석에 사용할 컬럼의 역할을 지정합니다.',
  },
  {
    value: 'missing',
    label: '결측값 처리',
    description: '대상 컬럼의 결측값을 확인하고 처리 방법을 설정합니다.',
  },
  {
    value: 'outlier',
    label: '이상값 처리',
    description: '정상적인 분포 범위를 벗어난 값을 확인합니다.',
  },
  {
    value: 'duplicate',
    label: '중복 데이터 처리',
    description: '동일한 데이터 행이 반복되는지 확인하고 처리합니다.',
  },
  {
    value: 'type',
    label: '데이터 유형 변경',
    description: '분석 목적에 맞게 데이터의 유형을 변경합니다.',
  },
  { value: 'filter', label: '데이터 필터링', description: '설정한 조건에 맞는 데이터만 남깁니다.' },
];
export const roleOptions = [
  { value: 'dimension', label: '집계 기준 (차원)' },
  { value: 'measure', label: '분석 값 (측정값)' },
  { value: 'identifier', label: '식별자' },
  { value: 'exclude', label: '분석에서 제외' },
];
export const typeOptions = [
  { value: 'integer', label: '정수' },
  { value: 'real', label: '실수' },
  { value: 'text', label: '문자' },
  { value: 'date', label: '날짜 (YYYY-MM-DD)' },
];
export const filterOptions = [
  { value: 'eq', label: '같음 (=)' },
  { value: 'ne', label: '같지 않음 (≠)' },
  { value: 'gt', label: '초과 (>)' },
  { value: 'gte', label: '이상 (≥)' },
  { value: 'lt', label: '미만 (<)' },
  { value: 'lte', label: '이하 (≤)' },
  { value: 'contains', label: '포함' },
];

export const isMissingValue = value => profilingText(value) === '';
export const countMissingValues = (columns, rows) =>
  rows.reduce(
    (sum, row) => sum + columns.filter((_, index) => isMissingValue(row[index])).length,
    0
  );

export function getPreprocessingSourceId(dataset, key, state) {
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const review = getCurrentGovernanceReview(dataset, state.governanceReviews?.[key]);
  const quality = (state.qualityIssues?.[key] ?? []).findLast(
    issue =>
      issue.column === ANALYSIS_REVIEW_COLUMN &&
      issue.type === ANALYSIS_REVIEW_CHECK &&
      (issue.validatedVersionId ?? issue.versionId) === version?.id &&
      issue.reviewState !== 'superseded' &&
      isSourceSensitivity(issue.sourceSensitivity)
  );
  return JSON.stringify([
    version?.id,
    version?.fileAssetId,
    version?.columns,
    getQualityEvidence(state.profilingRuns?.[key], ANALYSIS_REVIEW_COLUMN, ANALYSIS_REVIEW_CHECK),
    review?.classifications,
    quality
      ? {
          sensitivity: quality.sourceSensitivity,
          allowedUses: [...(quality.sourceAllowedUses ?? [])].sort(),
        }
      : review?.decision,
  ]);
}

export function getCurrentPreprocessingSession(dataset, key, state) {
  const session = state.preprocessingSessions?.[key];
  if (!session) return null;
  const currentId = getPreprocessingSourceId(dataset, key, state);
  if (session.sourceId === currentId) return session;
  // Existing preview sessions used the execution ID instead of its evidence.
  const legacy = JSON.parse(currentId);
  legacy[3] = state.profilingReviews?.[key]?.runId ?? null;
  return session.sourceId === JSON.stringify(legacy) ? session : null;
}

export function getPreprocessingColumnType(table, column) {
  return table.types[column] ?? table.columnTypes[column] ?? 'empty';
}

export function getPreprocessingTypeLabel(type) {
  return {
    integer: '정수',
    real: '실수',
    text: '문자',
    date: '날짜',
    boolean: '논리',
    identifier: '식별 코드',
    mixed: '혼합',
    empty: '값 없음',
  }[type];
}

export function getPreprocessingFilterOptions(type) {
  return filterOptions.filter(option =>
    type === 'boolean'
      ? ['eq', 'ne'].includes(option.value)
      : ['integer', 'real', 'date'].includes(type)
        ? option.value !== 'contains'
        : true
  );
}

function booleanValue(value) {
  if (typeof value === 'boolean') return value;
  const text = profilingText(value).toLowerCase();
  if (['true', 'yes', 'y', '예', '1'].includes(text)) return true;
  if (['false', 'no', 'n', '아니오', '0'].includes(text)) return false;
  throw new Error('논리 값은 true/false, 예/아니오 또는 1/0으로 입력해 주세요.');
}

function dateValue(value) {
  const timestamp = parseDataDate(value);
  if (timestamp === null) throw new Error('유효하지 않은 날짜가 포함되어 있습니다.');
  return timestamp;
}

function comparisonValue(value, type) {
  if (type === 'integer' || type === 'real') {
    const numeric = parseProfilingNumber(value);
    if (numeric === null) throw new Error('비교 조건과 대상 값은 숫자여야 합니다.');
    return numeric;
  }
  if (type === 'date') return dateValue(value);
  if (type === 'boolean') return booleanValue(value);
  return profilingText(value);
}

function replacementValue(value, type) {
  if (type === 'boolean') return booleanValue(value);
  if (type === 'empty' || type === 'mixed')
    throw new Error('값 없음·혼합 컬럼은 데이터 유형을 먼저 지정해 주세요.');
  return convertPreprocessingValue(value, type === 'identifier' ? 'text' : type);
}

export function detectPreprocessingOutliers(table, column, criterion = 'iqr') {
  const columnIndex = table.columns.indexOf(column);
  if (columnIndex < 0 || !['integer', 'real'].includes(getPreprocessingColumnType(table, column)))
    throw new Error('이상값 탐지는 숫자 컬럼에서 사용할 수 있습니다.');
  const numbers = table.rows.map(row =>
    isMissingValue(row[columnIndex]) ? null : parseProfilingNumber(row[columnIndex])
  );
  if (
    numbers.some(
      (value, index) => value === null && !isMissingValue(table.rows[index][columnIndex])
    )
  )
    throw new Error('이상값 탐지는 숫자 컬럼에서 사용할 수 있습니다.');
  const sorted = numbers.filter(value => value !== null).sort((a, b) => a - b);
  if (sorted.length < 4) throw new Error('이상값 탐지에는 숫자 값이 4개 이상 필요합니다.');
  let low, high;
  if (criterion === 'iqr') {
    const q1 = quantile(sorted, 0.25),
      q3 = quantile(sorted, 0.75);
    low = q1 - 1.5 * (q3 - q1);
    high = q3 + 1.5 * (q3 - q1);
  } else throw new Error('탐지 기준을 선택해 주세요.');
  if (!Number.isFinite(low) || !Number.isFinite(high))
    throw new Error('값의 범위가 너무 커서 이상값을 계산할 수 없습니다.');
  const indices = numbers.flatMap((value, index) =>
    value !== null && (value < low || value > high) ? [index] : []
  );
  return { numbers, low, high, indices };
}

export function getPreprocessingColumnSummary(table, column, criterion = 'iqr') {
  const index = table.columns.indexOf(column);
  if (index < 0) return null;
  const missing = table.rows.filter(row => isMissingValue(row[index])).length;
  const type = getPreprocessingColumnType(table, column);
  try {
    const outliers = detectPreprocessingOutliers(table, column, criterion);
    return {
      type,
      total: table.rows.length,
      missing,
      outliers: outliers.indices.length,
      low: outliers.low,
      high: outliers.high,
    };
  } catch (error) {
    return {
      type,
      total: table.rows.length,
      missing,
      outliers: null,
      outlierReason: error.message,
    };
  }
}

function quantile(sorted, position) {
  const index = (sorted.length - 1) * position;
  const low = Math.floor(index);
  return sorted[low] + (sorted[Math.ceil(index)] - sorted[low]) * (index - low);
}

export function convertPreprocessingValue(value, type) {
  if (isMissingValue(value)) return value;
  if (type === 'text') return profilingText(value);
  if (type === 'date') return new Date(dateValue(value)).toISOString().slice(0, 10);

  const numeric = parseProfilingNumber(value);
  if (numeric === null || (type === 'integer' && !Number.isSafeInteger(numeric)))
    throw new Error(
      type === 'integer'
        ? '정확한 정수로 변환할 수 없는 값이 있습니다.'
        : '숫자로 변환할 수 없는 값이 있습니다.'
    );
  if (!['integer', 'real'].includes(type)) throw new Error('변경할 유형을 선택해 주세요.');
  return numeric;
}

export function createPreprocessingTable(columns, rows) {
  return {
    columns: [...columns],
    rows: rows.map(row => columns.map((_, index) => row[index] ?? null)),
    rowIds: rows.map((_, index) => index),
    roles: {},
    types: {},
    columnTypes: Object.fromEntries(
      columns.map((column, index) => {
        const detected = detectColumnType(
          column,
          rows.map(row => row[index])
        );
        return [
          column,
          detected.typeFamily === 'numeric'
            ? detected.type === '정수'
              ? 'integer'
              : 'real'
            : detected.typeFamily === 'categorical'
              ? 'text'
              : detected.typeFamily,
        ];
      })
    ),
    markedCells: [],
    history: [],
  };
}

export function getPreprocessingDuplicateRows(table, column) {
  const indices =
    column === '__all__' ? table.columns.map((_, index) => index) : [table.columns.indexOf(column)];
  if (indices.includes(-1)) throw new Error('중복 판단 기준을 선택해 주세요.');
  const seen = new Set();
  const duplicates = [];
  table.rows.forEach((row, index) => {
    const signature = JSON.stringify(indices.map(i => [typeof row[i], row[i]]));
    if (seen.has(signature)) duplicates.push(index);
    else seen.add(signature);
  });
  return duplicates;
}

export function applyPreprocessingOperation(table, operation) {
  const { columns } = table;
  const { kind, column, method } = operation;
  const columnIndex = columns.indexOf(column);
  const tool = preprocessingTools.find(item => item.value === kind);
  const allMissingRows = kind === 'missing' && column === '__all__' && method === 'remove';
  if (!tool || (kind !== 'duplicate' && !allMissingRows && columnIndex < 0))
    throw new Error('대상 컬럼을 선택해 주세요.');
  const next = {
    ...table,
    rows: table.rows.map(row => [...row]),
    rowIds: [...table.rowIds],
    roles: { ...table.roles },
    types: { ...table.types },
    markedCells: [],
  };
  let affected = 0;
  const targets = new Set();
  let detail = '';
  if (kind === 'role') {
    const role = roleOptions.find(item => item.value === operation.role);
    if (!role) throw new Error('컬럼 역할을 선택해 주세요.');
    next.roles[column] = operation.role;
    affected = table.roles[column] === operation.role ? 0 : 1;
    detail = role.label;
  } else if (kind === 'type') {
    if (!typeOptions.some(item => item.value === operation.type))
      throw new Error('변경할 유형을 선택해 주세요.');
    next.rows.forEach((row, index) => {
      const converted = convertPreprocessingValue(row[columnIndex], operation.type);
      if (!Object.is(converted, row[columnIndex])) affected++;
      next.rows[index][columnIndex] = converted;
    });
    next.types[column] = operation.type;
    detail = typeOptions.find(item => item.value === operation.type)?.label;
  } else if (kind === 'missing') {
    table.rows.forEach((row, index) => {
      if (allMissingRows ? row.some(isMissingValue) : isMissingValue(row[columnIndex]))
        targets.add(index);
    });
    if (method === 'replace' || method === 'mean' || method === 'median') {
      const targetType = getPreprocessingColumnType(table, column);
      let replacement = operation.value;
      if (method === 'replace') {
        if (isMissingValue(replacement)) throw new Error('대체할 값을 입력해 주세요.');
        replacement = replacementValue(replacement, targetType);
      } else {
        if (!['integer', 'real'].includes(targetType))
          throw new Error('평균·중앙값 대체는 숫자 컬럼에서 사용할 수 있습니다.');
        const values = table.rows
          .map(row => row[columnIndex])
          .filter(value => !isMissingValue(value));
        const numbers = values.map(parseProfilingNumber);
        if (!numbers.length || numbers.includes(null))
          throw new Error('평균·중앙값 대체는 값이 있는 숫자 컬럼에서 사용할 수 있습니다.');
        const sorted = numbers.sort((a, b) => a - b);
        replacement =
          method === 'mean'
            ? sorted.reduce((sum, value) => sum + value / sorted.length, 0)
            : quantile(sorted, 0.5);
        if (!Number.isFinite(replacement))
          throw new Error('대체 값을 계산할 수 없습니다. 값의 범위를 확인해 주세요.');
        replacement = replacementValue(replacement, targetType);
      }
      targets.forEach(index => {
        next.rows[index][columnIndex] = replacement;
      });
      detail = `${method === 'mean' ? '평균값' : method === 'median' ? '중앙값' : '지정 값'}으로 대체: ${replacement}`;
    } else if (method !== 'remove') throw new Error('처리 방법을 선택해 주세요.');
    else detail = '결측 행 제거';
    affected = targets.size;
  } else if (kind === 'outlier') {
    const { numbers, low, high, indices } = detectPreprocessingOutliers(
      table,
      column,
      operation.criterion
    );
    indices.forEach(index => targets.add(index));
    if (!['check', 'remove', 'cap'].includes(method)) throw new Error('처리 방법을 선택해 주세요.');
    if (method === 'cap') {
      targets.forEach(index => {
        next.rows[index][columnIndex] = Math.min(high, Math.max(low, numbers[index]));
      });
      // Clipping may produce fractional values.
      next.types[column] = 'real';
    }
    if (method === 'check')
      next.markedCells = [...targets].map(index => `${table.rowIds[index]}:${columnIndex}`);
    affected = targets.size;
    detail = `IQR · ${method === 'check' ? '이상값 확인만' : method === 'remove' ? '이상값 행 제거' : '경계값으로 대체'}`;
  } else if (kind === 'duplicate') {
    const indices =
      operation.column === '__all__' ? columns.map((_, index) => index) : [columnIndex];
    getPreprocessingDuplicateRows(table, operation.column).forEach(index => targets.add(index));
    if (!['check', 'remove'].includes(method)) throw new Error('처리 방법을 선택해 주세요.');
    if (method === 'check')
      next.markedCells = [...targets].flatMap(index =>
        indices.map(i => `${table.rowIds[index]}:${i}`)
      );
    affected = targets.size;
    detail = method === 'check' ? '중복 확인만 (첫 행 이후의 중복 행)' : '중복 제거 (첫 행 유지)';
  } else if (kind === 'filter') {
    if (isMissingValue(operation.value)) throw new Error('조건 값을 입력해 주세요.');
    if (!filterOptions.some(item => item.value === operation.operator))
      throw new Error('필터 조건을 선택해 주세요.');
    const targetType = getPreprocessingColumnType(table, column);
    if (!getPreprocessingFilterOptions(targetType).some(item => item.value === operation.operator))
      throw new Error('대상 컬럼 유형에 사용할 수 없는 필터 조건입니다.');
    const target = comparisonValue(operation.value, targetType);
    table.rows.forEach((row, index) => {
      if (isMissingValue(row[columnIndex])) {
        targets.add(index);
        return;
      }
      const value = comparisonValue(row[columnIndex], targetType);
      const matches =
        value !== null &&
        {
          eq: () => value === target,
          ne: () => value !== target,
          gt: () => value > target,
          gte: () => value >= target,
          lt: () => value < target,
          lte: () => value <= target,
          contains: () => String(value).includes(target),
        }[operation.operator]();
      if (!matches) targets.add(index);
    });
    affected = targets.size;
    detail = `${filterOptions.find(item => item.value === operation.operator).label} ${operation.value} · 제외 ${affected}행`;
  }
  if (method === 'remove' || kind === 'filter') {
    next.rows = next.rows.filter((_, index) => !targets.has(index));
    next.rowIds = next.rowIds.filter((_, index) => !targets.has(index));
  }
  return {
    ...next,
    history: [
      ...table.history,
      { ...operation, label: tool.label, detail, affected, rowCount: next.rows.length },
    ],
  };
}

function getPreprocessingTool(kind) {
  return kind === 'reset'
    ? { label: '원본으로 초기화' }
    : preprocessingTools.find(tool => tool.value === kind);
}

export function replayPreprocessing(columns, rows, operations = []) {
  const lastReset = operations.findLastIndex(
    operation => operation.kind === 'reset' && !operation.reverted
  );
  return operations.reduce(
    (table, operation, index) => {
      try {
        if (operation.reverted) {
          const tool = getPreprocessingTool(operation.kind);
          if (!tool && index >= lastReset) throw new Error('전처리 작업을 찾을 수 없습니다.');
          return {
            ...table,
            history: [
              ...table.history,
              {
                ...operation,
                label: tool?.label ?? '이전 전처리 작업',
                skippedByReset: index < lastReset,
                detail: operation.revertedDetail ?? '',
                affected: 0,
                rowCount: table.rows.length,
              },
            ],
          };
        }
        if (operation.kind === 'reset') {
          const original = createPreprocessingTable(columns, rows);
          return {
            ...original,
            history: [
              ...table.history,
              {
                ...operation,
                label: getPreprocessingTool('reset').label,
                detail: '원본 데이터 복원',
                affected: original.rows.length,
                rowCount: original.rows.length,
              },
            ],
          };
        }
        const next = applyPreprocessingOperation(table, operation);
        if (index < lastReset) next.history[next.history.length - 1].skippedByReset = true;
        return next;
      } catch (error) {
        if (index < lastReset)
          return {
            ...table,
            history: [
              ...table.history,
              {
                ...operation,
                label: getPreprocessingTool(operation.kind)?.label ?? '이전 전처리 작업',
                detail: `복원 실패: ${error.message}`,
                affected: 0,
                rowCount: table.rows.length,
                skippedByReset: true,
              },
            ],
          };
        throw new Error(
          `${index + 1}번 작업 (${getPreprocessingTool(operation.kind)?.label ?? '전처리'}): ${error.message}`,
          { cause: error }
        );
      }
    },
    createPreprocessingTable(columns, rows)
  );
}

export function revisePreprocessingOperations(columns, rows, operations, index, replacement) {
  if (!Number.isInteger(index) || index < 0 || index >= operations.length)
    throw new Error('수정할 작업을 찾을 수 없습니다.');
  const next = replacement
    ? operations.map((operation, position) => (position === index ? replacement : operation))
    : operations.filter((_, position) => position !== index);
  return { operations: next, result: replayPreprocessing(columns, rows, next) };
}

export function togglePreprocessingOperation(columns, rows, operations, index) {
  if (!Number.isInteger(index) || index < 0 || index >= operations.length)
    throw new Error('되돌리거나 다시 실행할 작업을 찾을 수 없습니다.');
  const operation = operations[index];
  const reverted = !operation.reverted;
  const detail = reverted
    ? replayPreprocessing(columns, rows, operations).history[index].detail
    : operation.revertedDetail;
  const next = operations.map((item, position) =>
    position === index ? { ...item, reverted, revertedDetail: detail } : item
  );
  return { operations: next, result: replayPreprocessing(columns, rows, next) };
}

export function resetPreprocessingOperations(columns, rows, operations) {
  const next = [...operations, { kind: 'reset', column: '__all__' }];
  return { operations: next, result: replayPreprocessing(columns, rows, next) };
}

export function createPreprocessingSettings(kind, column = '') {
  return {
    kind,
    column: kind === 'duplicate' ? '__all__' : column,
    method: kind === 'missing' ? 'remove' : 'check',
    role: 'dimension',
    type: 'integer',
    criterion: 'iqr',
    operator: 'eq',
    value: '',
  };
}
