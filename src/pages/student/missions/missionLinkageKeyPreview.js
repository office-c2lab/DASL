import { getPreprocessingColumnType, isMissingValue } from './missionPreprocessing.js';
import { profilingText, parseProfilingNumber } from '../../../services/profiling/profilingTypes.js';
import { parseDataDate } from '../../../services/profiling/parseDataDate.js';
import { getLinkageColumnRestriction } from './missionLinkagePrivacy.js';
import { getLinkageKeyErrors } from './missionLinkageEngine.js';

export const linkageConnectionLabels = {
  pending: '설정 전',
  complete: '설정 완료',
  invalid: '연결 불가',
};

export function getLinkageConnectionState(ordered, config, index) {
  const [base, ...targets] = ordered;
  const key = config.keys[index];
  const connections = targets.map(input => {
    const selected = Boolean(key.baseColumn && key.targets?.[input.id]);
    const error = selected ? getLinkageKeyErrors([base, input], config)[index] : '';
    return { id: input.id, state: !selected ? 'pending' : error ? 'invalid' : 'complete', error };
  });
  const globalError = getLinkageKeyErrors(ordered, config)[index];
  if (connections.length && connections.every(item => item.state === 'complete') && globalError)
    connections.forEach(item => {
      item.state = 'invalid';
      item.error = globalError;
    });
  const state = connections.some(item => item.state === 'invalid')
    ? 'invalid'
    : connections.some(item => item.state === 'pending') || !key.baseColumn
      ? 'pending'
      : globalError
        ? 'invalid'
        : 'complete';
  return { state, error: globalError, connections };
}

function columnValues(input, column) {
  const index = input.columns.indexOf(column);
  if (index < 0 || getLinkageColumnRestriction(input, column)) return [];
  const type = getPreprocessingColumnType(input, column);
  if (type === 'mixed') return [];
  const values = new Map();
  for (const row of input.rows) {
    const value = row[index];
    if (isMissingValue(value)) continue;
    let token = profilingText(value);
    if (['integer', 'real'].includes(type)) token = parseProfilingNumber(value);
    if (type === 'date') token = parseDataDate(value);
    if (type === 'boolean') {
      const text = token.toLowerCase();
      token = ['true', 'yes', 'y', '예', '1'].includes(text)
        ? true
        : ['false', 'no', 'n', '아니오', '0'].includes(text)
          ? false
          : null;
    }
    if (token !== null && !values.has(token)) values.set(token, profilingText(value));
  }
  return [...values].map(([token, label]) => ({ token, label }));
}

export function getLinkageKeySamples(input, column) {
  return columnValues(input, column)
    .slice(0, 3)
    .map(item => item.label);
}

export function getLinkageKeyExplanation(ordered, key) {
  const columns = ordered.map((input, index) =>
    index === 0 ? key.baseColumn : key.targets?.[input.id]
  );
  if (
    columns.some(
      (column, index) =>
        !ordered[index].columns.includes(column) ||
        getLinkageColumnRestriction(ordered[index], column)
    )
  )
    return {
      title: '연결할 컬럼을 선택해 주세요.',
      detail: '같은 의미를 가진 컬럼을 선택하면 값이 같은 데이터를 연결할 수 있습니다.',
    };
  if (ordered.length === 1)
    return {
      title: `${columns[0]}을 기준으로 집계합니다.`,
      detail: '같은 값을 가진 데이터를 하나의 그룹으로 묶어 집계합니다.',
    };
  const candidates = ordered.map((input, index) => columnValues(input, columns[index]));
  const targets = candidates
    .slice(1)
    .map(values => new Map(values.map(item => [item.token, item.label])));
  const common = candidates[0].find(item => targets.every(values => values.has(item.token)));
  return {
    title: columns.every(column => column === columns[0])
      ? `같은 ${columns[0]}의 데이터를 연결합니다.`
      : '선택한 컬럼의 값이 같은 데이터를 연결합니다.',
    detail: common
      ? `${ordered.map((input, index) => `${input.name}의 ‘${index === 0 ? common.label : targets[index - 1].get(common.token)}’`).join(' · ')} 값이 같은 데이터를 연결합니다.`
      : '현재 선택한 컬럼에 공통으로 일치하는 값이 없습니다. 연결 기준과 데이터 값을 확인해 주세요.',
  };
}
