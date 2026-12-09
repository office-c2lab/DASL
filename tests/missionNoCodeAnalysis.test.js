import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import { runMissionNoCodeAnalysis } from '../src/pages/student/missions/analysis/missionNoCodeAnalysis.js';

const target = {
  kind: 'preprocessed',
  source: createPreprocessingTable(
    ['지역', '기준연도', '값', '비교값'],
    [
      ['A', 2024, 10, 20],
      ['A', 2025, 20, 40],
      ['B', 2025, 30, 60],
      ['B', 2025, 40, 80],
    ]
  ),
};
const run = options => runMissionNoCodeAnalysis(target, options);

test('whole-data queries return unaggregated columns and rows and apply common filters', () => {
  const before = structuredClone(target);
  const result = run({ type: 'query' });
  assert.deepEqual(result.columns, target.source.columns);
  assert.deepEqual(result.rows, target.source.rows);
  assert.equal(result.truncated, false);
  assert.equal(result.totalRows, 4);
  result.rows[0][0] = 'changed';
  assert.deepEqual(target, before);
  assert.deepEqual(
    run({ type: 'query', filters: [{ column: '지역', operator: 'eq', value: 'B' }] }).rows,
    target.source.rows.slice(2)
  );
  assert.deepEqual(
    run({ type: 'query', filters: [{ column: '값', operator: 'gt', value: 100 }] }).rows,
    []
  );
});

test('whole-data queries cap output after filtering and retain disclosure restrictions', () => {
  const large = {
    kind: 'linked',
    source: createPreprocessingTable(
      ['값', '비고'],
      Array.from({ length: 1200 }, (_, i) => [i, '표시 제한'])
    ),
  };
  const result = runMissionNoCodeAnalysis(large, { type: 'query' });
  assert.equal(result.rows.length, 1000);
  assert.equal(result.totalRows, 1200);
  assert.equal(result.truncated, true);
  assert.equal(result.rows[0][1], '표시 제한');
  const filtered = runMissionNoCodeAnalysis(large, {
    type: 'query',
    filters: [{ column: '값', operator: 'gte', value: 1100 }],
  });
  assert.equal(filtered.rows.length, 100);
  assert.equal(filtered.rows[0][0], 1100);
  assert.equal(filtered.truncated, false);
  const personal = { ...target, source: { ...target.source, dataUnit: 'individual' } };
  assert.throws(() => runMissionNoCodeAnalysis(personal, { type: 'query' }), /개인 단위/);
  const restricted = { ...target, source: { ...target.source, roles: { 값: 'exclude' } } };
  const visible = runMissionNoCodeAnalysis(restricted, { type: 'query' });
  assert.deepEqual(visible.columns, ['지역', '기준연도', '비교값']);
  assert.deepEqual(visible.rows[0], ['A', 2024, 20]);
  assert.throws(
    () =>
      runMissionNoCodeAnalysis(
        {
          ...target,
          source: {
            ...target.source,
            roles: Object.fromEntries(target.source.columns.map(column => [column, 'exclude'])),
          },
        },
        { type: 'query' }
      ),
    /조회할 수 있는 컬럼/
  );
});

test('basic aggregates and categorical distribution use actual values', () => {
  const stats = run({ columns: ['값'] });
  assert.equal(stats[0].sum, 100);
  assert.equal(stats[0].mean, 25);
  assert.deepEqual(run({ type: 'distribution', columns: ['지역'] }).rows, [
    ['A', 2],
    ['B', 2],
  ]);
  assert.equal(
    run({ type: 'distribution', columns: ['값'] }).rows.reduce((sum, row) => sum + row[1], 0),
    4
  );
});

test('trend and regional comparisons group the selected dimension and compute differences', () => {
  assert.deepEqual(run({ type: 'trend', columns: ['값'], dimension: '기준연도' }).rows, [
    ['2024', 1, 10, 10],
    ['2025', 3, 90, 30],
  ]);
  assert.deepEqual(run({ type: 'regional', columns: ['값'], dimension: '지역' }).rows, [
    ['B', 2, 70, 35, 10],
    ['A', 2, 30, 15, -10],
  ]);
  assert.throws(() => run({ type: 'trend', columns: ['값'], dimension: '지역' }), /연도/);
});

test('correlation validates distinct numeric columns and computes paired values', () => {
  assert.ok(
    Math.abs(run({ type: 'correlation', columns: ['값', '비교값'] }).rows[0][3] - 1) < 1e-12
  );
  assert.throws(() => run({ type: 'correlation', columns: ['값', '값'] }), /컬럼/);
  assert.throws(() => run({ type: 'correlation', columns: ['지역', '값'] }), /컬럼/);
});

test('IQR reports original row positions without mutating the selected source', () => {
  const source = createPreprocessingTable(['값'], [[10], [11], [12], [13], [14], [100]]);
  const before = structuredClone(source);
  const result = runMissionNoCodeAnalysis(
    { kind: 'linked', source },
    { type: 'outlier', columns: ['값'] }
  );
  assert.equal(result.rows.length, 1);
  assert.deepEqual(result.rows[0].slice(0, 3), [6, 6, 100]);
  assert.deepEqual(source, before);
  assert.deepEqual(run({ type: 'outlier', columns: ['값'] }).rows, []);
});

test('trend and regional settings execute multiple selected metrics with common filters', () => {
  const aggregations = [
    { id: 'sum', column: '값', fn: 'sum', name: '값 합계' },
    { id: 'avg', column: '비교값', fn: 'avg', name: '비교값 평균' },
  ];
  assert.deepEqual(run({ type: 'trend', dimension: '기준연도', aggregations }).rows, [
    [2024, 10, 20],
    [2025, 90, 60],
  ]);
  assert.deepEqual(run({ type: 'regional', dimension: '지역', aggregations }).rows, [
    ['B', 70, 20, 40, 70, 20, 40],
    ['A', 30, -20, -40, 30, -20, -40],
  ]);
  assert.deepEqual(
    run({
      type: 'trend',
      dimension: '기준연도',
      aggregations,
      filters: [{ column: '지역', operator: 'eq', value: 'B' }],
    }).rows,
    [[2025, 70, 70]]
  );
  assert.throws(() => run({ type: 'trend', dimension: '지역', aggregations }), /연도/);
  assert.throws(() => run({ type: 'regional', aggregations }), /기준/);
  assert.throws(() => run({ type: 'trend', dimension: '기준연도', aggregations: [] }), /추가/);
});
