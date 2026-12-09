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
  getAnalysisDefaultChartType,
  getAnalysisChartTypeOptions,
  getAnalysisChartSettings,
  getAnalysisScatterSeries,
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

test('chart type defaults preserve each analysis and scatter requires paired numeric results', () => {
  for (const [analysisType, expected] of [
    ['basic', 'bar'],
    ['query', 'bar'],
    ['distribution', 'bar'],
    ['regional', 'horizontal'],
    ['trend', 'line'],
    ['outlier', 'line'],
    ['correlation', 'scatter'],
  ])
    assert.equal(getAnalysisDefaultChartType({ analysisType }), expected);
  assert.equal(getAnalysisDefaultChartType({ method: 'sql', analysisType: 'trend' }), 'bar');
  const single = {
    result: {
      columns: ['지역', '합계'],
      rows: [
        ['A', 10],
        ['B', 20],
      ],
    },
  };
  assert.equal(
    getAnalysisChartTypeOptions(single).find(option => option.value === 'scatter').disabled,
    true
  );
  const pair = {
    result: {
      columns: ['X', 'Y'],
      rows: [
        [0, 2],
        [1, 3],
      ],
    },
  };
  assert.equal(
    getAnalysisChartTypeOptions(pair).find(option => option.value === 'scatter').disabled,
    false
  );
  const native = {
    result: { columns: [], rows: [], chart: { kind: 'scatter', points: [{ x: 1, y: 2 }] } },
  };
  assert.equal(
    getAnalysisChartTypeOptions(native).find(option => option.value === 'scatter').disabled,
    false
  );
});

test('generic scatter charts use distinct numeric axes and omit missing or suppressed pairs without changing the result', () => {
  const run = {
    method: 'sql',
    result: {
      columns: ['지역', 'X', 'Y'],
      rows: [
        ['A', 0, 0],
        ['B', 2, 4],
        ['C', null, 5],
        ['D', 3, '표시 제한'],
      ],
    },
  };
  const before = structuredClone(run);
  const series = getAnalysisScatterSeries(run, { xColumn: '1', yColumn: '2' });
  assert.deepEqual(series.axes, { xColumn: '1', yColumn: '2' });
  assert.deepEqual(series.points, [
    { x: 0, y: 0 },
    { x: 2, y: 4 },
  ]);
  assert.deepEqual(getAnalysisScatterSeries(run, { xColumn: '0', yColumn: '2' }).axes, {
    xColumn: '1',
    yColumn: '2',
  });
  assert.deepEqual(run, before);
  assert.deepEqual(
    getAnalysisScatterSeries({ result: { columns: ['한 값'], rows: [[1], [2]] } }).points,
    []
  );
});

test('generic scatter display caps points without trimming stored rows', () => {
  const run = {
    result: { columns: ['X', 'Y'], rows: Array.from({ length: 250 }, (_, i) => [i, i * 2]) },
  };
  const series = getAnalysisScatterSeries(run, { xColumn: '0', yColumn: '1' });
  assert.equal(series.points.length, MAX_ANALYSIS_CHART_POINTS);
  assert.equal(series.omitted, 50);
  assert.equal(run.result.rows.length, 250);
});

test('saved chart settings restore valid choices and safely replace unavailable legacy selections', () => {
  const run = {
    method: 'sql',
    result: {
      columns: ['지역', '인구'],
      rows: [
        ['A', 10],
        ['B', 20],
      ],
    },
    chartSettings: { chartType: 'line', xColumn: 'row', yColumn: '1' },
  };
  const before = structuredClone(run);
  assert.deepEqual(getAnalysisChartSettings(run), run.chartSettings);
  assert.deepEqual(
    getAnalysisChartSettings(run, { chartType: 'scatter', xColumn: '99', yColumn: '0' }),
    {
      chartType: 'bar',
      xColumn: '0',
      yColumn: '1',
    }
  );
  assert.deepEqual(run, before);
  assert.deepEqual(
    getAnalysisChartSettings({ method: 'basic', analysisType: 'regional', result: run.result }),
    {
      chartType: 'horizontal',
      xColumn: '0',
      yColumn: '1',
    }
  );
});
