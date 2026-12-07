import { parseDataDate } from './parseDataDate.js';
export const PROFILING_ANALYSIS_VERSION = 2;
const identifierName =
  /코드|번호|우편|학번|사번|식별|(?:^|[_\s])id(?:$|[_\s])|(?:^|[_\s])code(?:$|[_\s])|uuid|postal|zip/i;
const booleanName = /여부|(?:^|_)(?:is_|has_|yn$)/i;
const booleanCamelName = /^(?:is|has)[A-Z]/;
const dateName = /날짜|일자|일시|생년월일|(?:^|_)(?:date|datetime)(?:$|_)/i;
const numericPattern = /^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const trueFalse = /^(?:true|false|yes|no|y|n|예|아니오)$/i;
const typeLabels = {
  integer: '정수',
  real: '실수',
  text: '문자',
  date: '날짜',
  boolean: '논리',
  identifier: '식별 코드',
};

export function profilingText(value) {
  return value instanceof Date && Number.isFinite(value.getTime())
    ? value.toISOString()
    : String(value ?? '').trim();
}
export function parseProfilingNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !numericPattern.test(value.trim())) return null;
  const parsed = Number(value.trim().replaceAll(',', ''));
  return Number.isFinite(parsed) ? parsed : null;
}
function cellKind(value, name) {
  const text = profilingText(value);
  if (
    typeof value === 'boolean' ||
    trueFalse.test(text) ||
    ((booleanName.test(name) || booleanCamelName.test(name)) && /^[01]$/.test(text))
  )
    return 'boolean';
  if (parseDataDate(value, dateName.test(name)) !== null) return 'date';
  if (
    typeof value === 'string' &&
    (/^0\d+$/.test(text) || (/^[+-]?\d+$/.test(text) && !Number.isSafeInteger(Number(text))))
  )
    return 'identifier';
  const numeric = parseProfilingNumber(value);
  if (numeric !== null) return Number.isInteger(numeric) ? 'integer' : 'real';
  return 'text';
}

export function detectColumnType(name, values) {
  const present = values.filter(value => profilingText(value) !== '');
  if (!present.length)
    return { type: '값 없음', typeLabel: '값 없음', typeFamily: 'empty', typeCounts: {} };
  if (identifierName.test(name) || /(?:Id|ID|Code)$/.test(name))
    return {
      type: '식별 코드',
      typeLabel: '식별 코드',
      typeFamily: 'identifier',
      typeCounts: { '식별 코드': present.length },
    };
  if (
    present.every(value => /^[+-]?\d+$/.test(profilingText(value))) &&
    present.some(value => cellKind(value, name) === 'identifier')
  )
    return {
      type: '식별 코드',
      typeLabel: '식별 코드',
      typeFamily: 'identifier',
      typeCounts: { '식별 코드': present.length },
    };
  const counts = new Map();
  present.forEach(value => {
    const kind = cellKind(value, name);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  });
  const kinds = [...counts.keys()];
  const typeCounts = Object.fromEntries(
    [...counts].map(([kind, count]) => [typeLabels[kind], count])
  );
  if (kinds.every(kind => kind === 'integer' || kind === 'real')) {
    const type = counts.has('real') ? '실수' : '정수';
    return { type, typeLabel: `숫자 · ${type}`, typeFamily: 'numeric', typeCounts };
  }
  if (kinds.length > 1) return { type: '혼합', typeLabel: '혼합', typeFamily: 'mixed', typeCounts };
  const kind = kinds[0];
  return {
    type: typeLabels[kind],
    typeLabel: typeLabels[kind],
    typeFamily: kind === 'text' ? 'categorical' : kind,
    typeCounts,
  };
}

export function isNumericType(profile) {
  return (
    profile?.typeFamily === 'numeric' ||
    (!profile?.typeFamily && ['숫자', '정수', '실수'].includes(profile?.type))
  );
}
export function supportsProfilingCheck(profile, check) {
  return check !== 'statistics' || isNumericType(profile);
}
export function inferTableTypes(columns, rows) {
  return Object.fromEntries(
    columns.map((name, index) => [
      name,
      detectColumnType(
        name,
        rows.map(row => row[index])
      ),
    ])
  );
}
