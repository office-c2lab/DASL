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
  assert.deepEqual(result.rows[0].slice(0, 2), [6, 100]);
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
    ['B', 70, 70],
    ['A', 30, 30],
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
