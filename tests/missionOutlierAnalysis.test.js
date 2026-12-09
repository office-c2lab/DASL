import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import { runMissionNoCodeAnalysis } from '../src/pages/student/missions/analysis/missionNoCodeAnalysis.js';
import {
  validateOutlierSettings,
  getOutlierSettings,
  outlierConditionLabel,
} from '../src/pages/student/missions/analysis/missionOutlierAnalysis.js';
const target = values => ({
  kind: 'linked',
  source: {
    ...createPreprocessingTable(
      ['측정값'],
      values.map(value => [value])
    ),
    types: { 측정값: 'real' },
  },
});
const run = (input, settings, filters = []) =>
  runMissionNoCodeAnalysis(input, {
    type: 'outlier',
    columns: ['측정값'],
    outlierSettings: settings,
    filters,
  });

test('legacy outlier settings still use IQR and keep original data intact', () => {
  const input = target([10, 11, 12, 13, 14, 100]);
  const before = structuredClone(input);
  assert.deepEqual(run(input).rows, [[6, 6, 100, 7.5, 17.5]]);
  assert.deepEqual(input, before);
  assert.equal(getOutlierSettings().method, 'iqr');
  assert.equal(outlierConditionLabel(), 'IQR · 1.5배');
});

test('Z-score uses population standard deviation and supports configurable strict thresholds', () => {
  const input = target([...Array(15).fill(1), 100]);
  const result = run(input, { method: 'zscore', threshold: '3' });
  assert.deepEqual(result.columns, ['분석 대상 행', '원본 데이터 행', '측정값', 'Z-score']);
  assert.equal(result.rows.length, 1);
  assert.deepEqual(result.rows[0].slice(0, 3), [16, 16, 100]);
  assert.ok(Math.abs(result.rows[0][3] - Math.sqrt(15)) < 1e-12);
  assert.deepEqual(run(input, { method: 'zscore', threshold: 4 }).rows, []);
  assert.deepEqual(run(target([7, 7, 7]), { method: 'zscore', threshold: 0.5 }).rows, []);
  const extreme = run(target([-1e308, 1e308]), { method: 'zscore', threshold: 0.5 });
  assert.equal(extreme.rows.length, 2);
  assert.ok(extreme.rows.every(row => Number.isFinite(row[3])));
});

test('custom ranges flag only values outside inclusive bounds and omit missing/suppressed cells', () => {
  const input = target([-1, 0, 5, 10, 11, null, '', '표시 제한']);
  const before = structuredClone(input);
  const result = run(input, { method: 'range', lower: '0', upper: '10' });
  assert.deepEqual(result.rows, [
    [1, 1, -1, 0, 10],
    [5, 5, 11, 0, 10],
  ]);
  assert.deepEqual(input, before);
  assert.deepEqual(
    run(target([1, 2, 3]), { method: 'range', lower: 2, upper: 2 }).rows.map(row => row[2]),
    [1, 3]
  );
  assert.deepEqual(
    run(target([1000, 1500]), { method: 'range', lower: '1,000', upper: '2,000' }).rows,
    []
  );
});

test('invalid methods, thresholds, missing/reversed bounds and insufficient values are rejected', () => {
  for (const threshold of ['', 'abc', '0', '-1', 'Infinity'])
    assert.throws(() => validateOutlierSettings({ method: 'zscore', threshold }), /0보다 큰/);
  for (const settings of [
    { method: 'range', lower: '', upper: 1 },
    { method: 'range', lower: 0, upper: 'abc' },
    { method: 'range', lower: 2, upper: 1 },
    { method: 'invalid' },
  ])
    assert.throws(() => validateOutlierSettings(settings));
  assert.throws(() => run(target([1, 2, 3]), { method: 'iqr' }), /4개/);
  assert.throws(() => run(target([1]), { method: 'zscore' }), /2개/);
  assert.throws(() => run(target(['', null]), { method: 'range', lower: 0, upper: 1 }), /1개/);
});

test('common filters are applied before each method and result limits stay enforced', () => {
  const input = target([1, 2, 3, 100]);
  assert.deepEqual(
    run(input, { method: 'range', lower: 0, upper: 10 }, [
      { column: '측정값', operator: 'lt', value: 10 },
    ]).rows,
    []
  );
  const result = run(target(Array(1010).fill(100)), { method: 'range', lower: 0, upper: 10 });
  assert.equal(result.rows.length, 1000);
  assert.equal(result.truncated, true);
  assert.equal(outlierConditionLabel({ method: 'zscore', threshold: '2' }), 'Z-score 절댓값 > 2');
  assert.equal(
    outlierConditionLabel({ method: 'range', lower: 0, upper: 10 }),
    '사용자 지정 범위 0 ~ 10'
  );
});
