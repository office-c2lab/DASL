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

test('removed Z-score and custom ranges cannot execute or validate', () => {
  for (const method of ['zscore', 'range', 'invalid']) {
    assert.throws(() => validateOutlierSettings({ method }), /지원하지 않는/);
    assert.throws(() => run(target([1, 2, 3, 100]), { method }), /지원하지 않는/);
  }
});

test('IQR excludes missing and suppressed cells and rejects fewer than four numeric values', () => {
  assert.equal(run(target([10, 11, 12, 13, 14, 100, null, '', '표시 제한'])).candidateCount, 1);
  assert.throws(() => run(target([1, 2, 3])), /4개/);
  assert.throws(() => run(target(['', null, '표시 제한'])), /4개/);
  assert.deepEqual(getOutlierSettings({ method: 'iqr', threshold: 3, lower: 0, upper: 10 }), {
    method: 'iqr',
  });
});

test('common filters apply before IQR and result limits retain the full candidate count', () => {
  assert.deepEqual(
    run(target([1, 2, 3, 4, 100]), undefined, [{ column: '측정값', operator: 'lt', value: 10 }])
      .rows,
    []
  );
  const result = run(target([...Array(5000).fill(0), ...Array(1010).fill(100)]));
  assert.equal(result.rows.length, 1000);
  assert.equal(result.candidateCount, 1010);
  assert.equal(result.truncated, true);
  assert.equal(result.chart.points.length, 200);
});
