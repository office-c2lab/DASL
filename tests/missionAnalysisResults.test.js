import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import { runMissionNoCodeAnalysis } from '../src/pages/student/missions/analysis/missionNoCodeAnalysis.js';
import {
  getAnalysisResultTable,
  getAnalysisNumericColumns,
  getAnalysisDefaultAxes,
  getAnalysisChartSeries,
  MAX_ANALYSIS_CHART_POINTS,
} from '../src/pages/student/missions/analysis/missionAnalysisResultData.js';
const target = {
  kind: 'preprocessed',
  source: createPreprocessingTable(
    ['지역', '기준연도', '지표 A', '지표 B'],
    [
      ['A', 2024, 10, 20],
      ['B', 2025, 20, 40],
      ['A', 2025, 30, 60],
      ['B', 2025, 40, 80],
    ]
  ),
};

test('result charts preserve numeric zero, skip missing/suppressed cells and use group labels', () => {
  const run = {
    method: 'basic',
    analysisType: 'basic',
    groupBy: '지역',
    result: {
      columns: ['지역', '합계'],
      rows: [
        ['A', 0],
        ['B', null],
        ['C', '표시 제한'],
        ['D', 20],
      ],
    },
  };
  assert.deepEqual(getAnalysisDefaultAxes(run), { xColumn: '0', yColumn: '1' });
  assert.deepEqual(getAnalysisNumericColumns(run.result), [{ value: '1', label: '합계' }]);
  assert.deepEqual(getAnalysisChartSeries(run).points, [
    { label: 'A', value: 0 },
    { label: 'D', value: 20 },
  ]);
  const years = {
    ...run,
    analysisType: 'trend',
    result: {
      columns: ['기준연도', '합계'],
      rows: [
        [2024, 10],
        [2025, 30],
      ],
    },
  };
  assert.equal(getAnalysisDefaultAxes(years).yColumn, '1');
  assert.deepEqual(getAnalysisChartSeries(years).points, [
    { label: '2024', value: 10 },
    { label: '2025', value: 30 },
  ]);
});

test('SQL and legacy results support charts while empty/all-masked results stay empty', () => {
  const sql = { method: 'sql', result: { columns: ['행 수'], rows: [[25]] } };
  assert.deepEqual(getAnalysisChartSeries(sql).points, [{ label: '1', value: 25 }]);
  const legacy = { result: [{ column: '값', count: 4, sum: 100, mean: 25, min: 10, max: 40 }] };
  assert.equal(getAnalysisResultTable(legacy).rows[0][2], 100);
  const masked = { method: 'sql', result: { columns: ['값'], rows: [['표시 제한'], [null]] } };
  assert.deepEqual(getAnalysisChartSeries(masked).points, []);
  assert.deepEqual(
    getAnalysisChartSeries({ method: 'sql', result: { columns: ['값'], rows: [] } }).points,
    []
  );
});

test('chart display limits preserve the full result table', () => {
  const run = {
    method: 'sql',
    result: { columns: ['값'], rows: Array.from({ length: 250 }, (_, i) => [i]), truncated: true },
  };
  assert.equal(getAnalysisChartSeries(run).points.length, MAX_ANALYSIS_CHART_POINTS);
  assert.equal(getAnalysisChartSeries(run).omitted, 50);
  assert.equal(getAnalysisResultTable(run).rows.length, 250);
  assert.equal(getAnalysisResultTable(run).rows.at(-1)[0], 249);
});

test('correlation chart persists actual pairs after filters', () => {
  const result = runMissionNoCodeAnalysis(target, {
    type: 'correlation',
    columns: ['지표 A', '지표 B'],
    filters: [{ column: '지역', operator: 'eq', value: 'A' }],
  });
  assert.deepEqual(result.chart.points, [
    { x: 10, y: 20 },
    { x: 30, y: 60 },
  ]);
  assert.equal(result.chart.totalPoints, 2);
  assert.equal(result.chart.xLabel, '지표 A');
});

test('outlier charts retain valid context, candidate flags and bounds even when no candidates exist', () => {
  const input = {
    kind: 'linked',
    source: {
      ...createPreprocessingTable(['값'], [[0], [1], [2], [100], ['표시 제한'], ['']]),
      types: { 값: 'real' },
    },
  };
  const result = runMissionNoCodeAnalysis(input, {
    type: 'outlier',
    columns: ['값'],
    outlierSettings: { method: 'range', lower: 0, upper: 10 },
  });
  assert.equal(result.validCount, 4);
  assert.equal(result.candidateCount, 1);
  assert.deepEqual(result.chart.bounds, [0, 10]);
  assert.deepEqual(
    result.chart.points.map(point => point.outlier),
    [false, false, false, true]
  );
  assert.equal(result.chart.points[0].value, 0);
  const noCandidates = runMissionNoCodeAnalysis(input, {
    type: 'outlier',
    columns: ['값'],
    outlierSettings: { method: 'range', lower: 0, upper: 200 },
  });
  assert.equal(noCandidates.rows.length, 0);
  assert.equal(noCandidates.chart.points.length, 4);
});
