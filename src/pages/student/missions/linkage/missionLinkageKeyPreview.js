import {
  getPreprocessingColumnType,
  isMissingValue,
} from '../preprocessing/missionPreprocessing.js';
import {
  profilingText,
  parseProfilingNumber,
} from '../../../../services/profiling/profilingTypes.js';
import { parseDataDate } from '../../../../services/profiling/parseDataDate.js';
import { getLinkageColumnRestriction } from './missionLinkagePrivacy.js';
import { getLinkageKeyErrors } from './missionLinkageEngine.js';
import { areLinkageTypesCompatible } from './missionLinkageColumns.js';

const normalizedMeaning = name =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_\-()]/g, '');
const meaningGroups = [
  ['time', /연도|년도|날짜|일자|일시|year|date|time/],
  ['place', /지역|행정구역|읍면동|시군구|행정동|region|district|area.?code/],
  ['population', /인구|총인구|남성|여성|population/],
  ['households', /가구|세대수|household/],
  ['amount', /금액|매출|소득|비용|가격|amount|price|revenue/],
  ['area', /면적|넓이|area|size/],
  ['age', /나이|연령|age/],
];
const meaningGroup = column =>
  meaningGroups.find(([, pattern]) => pattern.test(normalizedMeaning(column)))?.[0];

export function getLinkageMeaningWarnings(ordered, key) {
  const [base, ...targets] = ordered;
  const column = key.baseColumn;
  if (!base.columns.includes(column) || getLinkageColumnRestriction(base, column)) return [];
  return targets.flatMap(input => {
    const target = key.targets?.[input.id];
    if (
      !input.columns.includes(target) ||
      getLinkageColumnRestriction(input, target) ||
      !areLinkageTypesCompatible([
        getPreprocessingColumnType(base, column),
        getPreprocessingColumnType(input, target),
      ])
    )
      return [];
    if (normalizedMeaning(column) === normalizedMeaning(target)) return [];
    const first = meaningGroup(column);
    const second = meaningGroup(target);
    if (first && first === second) return [];
    return [
      `${base.name}의 ‘${column}’과 ${input.name}의 ‘${target}’은 ${first && second ? '서로 다른 의미일 수 있습니다' : '컬럼 이름이 다릅니다'}. 같은 대상을 나타내는 컬럼인지 확인해 주세요.`,
    ];
  });
}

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
