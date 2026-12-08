import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPreprocessingColumnType,
  createPreprocessingTable,
} from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  createLinkageConfig as createEmptyLinkageConfig,
  calculateLinkageExample as runMissionLinkage,
  changeLinkageBase,
  getLinkageBasicStatistics,
  getLinkageFunctionSql,
} from '../src/pages/student/missions/linkage/missionLinkageEngine.js';
// Explicit arithmetic fixtures: the student form deliberately starts empty.
function createLinkageConfig(inputs) {
  const config = createEmptyLinkageConfig(inputs);
  for (const input of inputs) {
    const key = config.keys[0];
    if (input.id !== config.baseDatasetId && !key.targets[input.id])
      key.targets[input.id] = input.columns.includes(key.baseColumn)
        ? key.baseColumn
        : input.columns[0];
    const column = input.columns.find(name => name !== key.baseColumn) ?? input.columns[0];
    config.aggregations[input.id] = [
      {
        id: input.id,
        column,
        fn: ['integer', 'real'].includes(getPreprocessingColumnType(input, column))
          ? 'sum'
          : 'count',
        alias: `${input.id} 집계`,
      },
    ];
  }
  return config;
}
const input = (id, columns, rows) => ({
  ...createPreprocessingTable(columns, rows),
  id,
  name: id,
  fingerprint: `${id}-fingerprint`,
  versionId: 'v1',
});
const population = input(
  'population',
  ['지역', '인구'],
  [
    ['A', 10],
    ['A', 20],
    ['B', 5],
    ['C', null],
    [null, 8],
  ]
);
const facilities = input(
  'facilities',
  ['지역', '시설명'],
  [
    ['A', '도서관'],
    ['A', '문화'],
    ['B', null],
    ['D', '체육'],
    [null, '미상'],
  ]
);
const config = () => ({
  datasetIds: ['population', 'facilities'],
  baseDatasetId: 'population',
  joinType: 'inner',
  keys: [{ id: 'k1', baseColumn: '지역', targets: { facilities: '지역' } }],
  aggregations: {
    population: [{ id: 'm1', column: '인구', fn: 'sum', alias: '총인구 합계' }],
    facilities: [{ id: 'm2', column: '시설명', fn: 'count', alias: '시설 수' }],
  },
});

test('aggregation precedes joining so repeated keys do not multiply rows or totals', () => {
  const before = JSON.stringify([population, facilities]);
  const result = runMissionLinkage([population, facilities], config());
  assert.deepEqual(result.columns, ['지역', '총인구 합계', '시설 수']);
  assert.deepEqual(result.rows, [
    ['A', 30, 2],
    ['B', 5, 0],
  ]);
  assert.equal(result.matchedGroups, 2);
  assert.equal(result.unmatchedGroups, 4);
  assert.equal(result.sources[0].groupCount, 4);
  assert.equal(result.sources[0].missingKeyGroups, 1);
  assert.equal(JSON.stringify([population, facilities]), before);
});

test('left join preserves unmatched base groups and never matches missing keys', () => {
  const result = runMissionLinkage([population, facilities], { ...config(), joinType: 'left' });
  assert.deepEqual(result.rows, [
    ['A', 30, 2],
    ['B', 5, 0],
    ['C', null, null],
    [null, 8, null],
  ]);
  assert.equal(
    result.rows.some(row => row[0] === 'D'),
    false
  );
  const rowCount = config();
  rowCount.aggregations.facilities[0] = {
    id: 'm2',
    column: '__rows__',
    fn: 'count',
    alias: '전체 시설 행',
  };
  assert.equal(runMissionLinkage([population, facilities], rowCount).rows[1][2], 1);
});

test('composite numeric keys normalize grouped numeric strings and preserve identifier zeroes', () => {
  const a = input(
    'a',
    ['지역', '연도', '금액'],
    [
      ['A', '2,025', 10],
      ['A', '2024', 20],
    ]
  );
  const b = input(
    'b',
    ['지역', '연도', '건수'],
    [
      ['A', 2025, 2],
      ['A', 2023, 3],
    ]
  );
  const c = createLinkageConfig([a, b]);
  c.keys.push({ id: 'year', baseColumn: '연도', targets: { b: '연도' } });
  assert.deepEqual(
    runMissionLinkage([a, b], c).rows.map(row => row.slice(0, 2)),
    [['A', 2025]]
  );
  const codeA = input(
    'a',
    ['식별코드', '금액'],
    [
      ['001', 10],
      ['1', 20],
    ]
  );
  const codeB = input('b', ['식별코드', '건수'], [['1', 3]]);
  assert.deepEqual(
    runMissionLinkage([codeA, codeB], createLinkageConfig([codeA, codeB])).rows.map(row => row[0]),
    ['1']
  );
});

test('date keys normalize equivalent dates and reject incompatible key types', () => {
  const a = input('a', ['날짜', '금액'], [['2025/1/2', 10]]);
  const b = input('b', ['날짜', '건수'], [['2025-01-02', 1]]);
  assert.equal(runMissionLinkage([a, b], createLinkageConfig([a, b])).rows.length, 1);
  const numeric = input('b', ['날짜', '건수'], [[2025, 1]]);
  assert.throws(
    () => runMissionLinkage([a, numeric], createLinkageConfig([a, numeric])),
    /유형을 맞춰/
  );
});

test('multiple aggregate functions handle missing values and duplicate output names are rejected', () => {
  const c = config();
  c.aggregations.population = ['sum', 'avg', 'min', 'max', 'count'].map(fn => ({
    id: fn,
    column: '인구',
    fn,
    alias: fn,
  }));
  const result = runMissionLinkage([population, facilities], c);
  assert.deepEqual(result.rows[0], ['A', 30, 15, 10, 20, 2, 2]);
  c.aggregations.facilities[0].alias = 'sum';
  assert.throws(() => runMissionLinkage([population, facilities], c), /중복/);
  c.aggregations.facilities[0].alias = '지역';
  assert.throws(() => runMissionLinkage([population, facilities], c), /중복/);
});

test('three datasets join against the chosen base with all target aggregations preserved', () => {
  const third = input(
    'third',
    ['지역', '가구'],
    [
      ['A', 4],
      ['C', 5],
    ]
  );
  const c = createLinkageConfig([population, facilities, third]);
  assert.deepEqual(
    runMissionLinkage([population, facilities, third], c).rows.map(row => row[0]),
    ['A']
  );
  const swapped = changeLinkageBase({ ...c, joinType: 'left' }, 'third');
  const result = runMissionLinkage([population, facilities, third], swapped);
  assert.deepEqual(
    result.rows.map(row => row[0]),
    ['A', 'C']
  );
  assert.equal(result.sources[0].id, 'third');
  assert.equal(result.columns.length, 4);
});

test('invalid configuration is rejected and overflow never produces non-finite saved values', () => {
  const c = config();
  c.keys = [];
  assert.throws(() => runMissionLinkage([population, facilities], c), /하나 이상/);
  const bad = config();
  bad.aggregations.facilities[0].fn = 'sum';
  assert.throws(() => runMissionLinkage([population, facilities], bad), /숫자 컬럼/);
  const blank = config();
  blank.aggregations.population[0].alias = ' ';
  assert.throws(() => runMissionLinkage([population, facilities], blank), /결과 컬럼명/);
  const duplicate = config();
  duplicate.keys.push({ ...duplicate.keys[0], id: 'k2' });
  assert.throws(() => runMissionLinkage([population, facilities], duplicate), /중복/);
  const huge = input(
    'population',
    ['지역', '인구'],
    [
      ['A', Number.MAX_VALUE],
      ['A', Number.MAX_VALUE],
    ]
  );
  assert.throws(() => runMissionLinkage([huge, facilities], config()), /너무 커서/);
});

test('basic statistics respect identifier types and empty inner results remain valid', () => {
  const a = input('a', ['식별코드', '값'], [['001', 10]]);
  const b = input('b', ['식별코드', '값'], [['001', 20]]);
  const result = runMissionLinkage([a, b], createLinkageConfig([a, b]));
  const stats = getLinkageBasicStatistics(result);
  assert.equal(stats[0].min, null);
  assert.equal(stats[1].mean, 10);
  const other = input('b', ['식별코드', '값'], [['002', 20]]);
  assert.equal(runMissionLinkage([a, other], createLinkageConfig([a, other])).rows.length, 0);
});

test('COUNT DISTINCT excludes missing values and deduplicates according to the column type', () => {
  const repeated = input(
    'facilities',
    ['지역', '시설명'],
    [
      ['A', '도서관'],
      ['A', '도서관'],
      ['A', ''],
      ['A', null],
    ]
  );
  const c = config();
  c.aggregations.facilities[0].fn = 'countDistinct';
  const result = runMissionLinkage([population, repeated], c);
  assert.deepEqual(result.rows, [['A', 30, 1]]);
  assert.equal(result.columnTypes['시설 수'], 'integer');
  assert.equal(getLinkageFunctionSql('countDistinct'), 'COUNT DISTINCT');
  const groupedNumbers = input(
    'population',
    ['지역', '인구'],
    [
      ['A', '1,000'],
      ['A', '1000.0'],
    ]
  );
  c.aggregations.population[0].fn = 'countDistinct';
  assert.equal(runMissionLinkage([groupedNumbers, repeated], c).rows[0][1], 1);
  const codes = input(
    'population',
    ['지역', '식별코드'],
    [
      ['A', '001'],
      ['A', '1'],
      ['A', '001'],
    ]
  );
  c.aggregations.population[0].column = '식별코드';
  assert.equal(runMissionLinkage([codes, repeated], c).rows[0][1], 2);
  const missing = input(
    'facilities',
    ['지역', '시설명'],
    [
      ['A', null],
      ['A', ''],
    ]
  );
  assert.equal(
    runMissionLinkage([population, missing], {
      ...config(),
      aggregations: { ...config().aggregations, facilities: c.aggregations.facilities },
    }).rows[0][2],
    0
  );
});

test('COUNT DISTINCT requires an actual column while COUNT supports whole-row counts', () => {
  const c = config();
  c.aggregations.facilities[0] = {
    ...c.aggregations.facilities[0],
    column: '__rows__',
    fn: 'countDistinct',
  };
  assert.throws(() => runMissionLinkage([population, facilities], c), /집계 컬럼/);
  c.aggregations.facilities[0].fn = 'count';
  assert.equal(runMissionLinkage([population, facilities], c).rows[0][2], 2);
});
