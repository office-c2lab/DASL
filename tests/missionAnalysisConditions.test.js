import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  applyAnalysisFilters,
  runAnalysisAggregations,
  validateAnalysisAggregations,
} from '../src/pages/student/missions/analysis/missionAnalysisConditions.js';
import { runMissionNoCodeAnalysis } from '../src/pages/student/missions/analysis/missionNoCodeAnalysis.js';
import { analysisWorkspaceMatchesRun } from '../src/pages/student/missions/analysis/missionAnalysisState.js';
import {
  getAnalysisDefaultAxes,
  getAnalysisChartSeries,
  getAnalysisNumericColumns,
} from '../src/pages/student/missions/analysis/missionAnalysisResultData.js';

const target = {
  kind: 'preprocessed',
  source: createPreprocessingTable(
    ['지역', '값', '날짜', '여부'],
    [
      ['A', 10, '2025-01-02', true],
      ['A', 20, '2025-01-10', false],
      ['B', 30, '2025-02-01', true],
      ['B', 30, '2025-02-02', true],
      ['B', '', '', false],
    ]
  ),
};
const metric = (fn, column = '값', name = fn) => ({ id: fn, fn, column, name });
const filter = (column, operator, value = '') => ({ column, operator, value });

test('grouped aggregates support six functions, all rows, nulls and whole-dataset totals', () => {
  const metrics = ['sum', 'avg', 'count', 'countDistinct', 'min', 'max'].map(fn => metric(fn));
  metrics.push(metric('count', '*', '행 수'));
  assert.deepEqual(runAnalysisAggregations(target, '지역', metrics).rows, [
    ['A', 30, 15, 2, 2, 10, 20, 2],
    ['B', 60, 30, 2, 1, 30, 30, 3],
  ]);
  assert.deepEqual(runAnalysisAggregations(target, '', [metric('sum')]).rows, [[90]]);
  assert.throws(() => validateAnalysisAggregations(target, '', []), /추가/);
  assert.throws(
    () => validateAnalysisAggregations(target, '', [metric('sum', '지역')]),
    /집계 함수/
  );
  assert.throws(
    () => validateAnalysisAggregations(target, '지역', [metric('sum', '값', '지역')]),
    /고유한/
  );
  assert.throws(
    () => validateAnalysisAggregations(target, '', [metric('sum'), metric('sum')]),
    /고유한/
  );
});

test('common filters combine conditions and compare numeric, date, boolean and text values by type', () => {
  const before = structuredClone(target);
  assert.deepEqual(
    applyAnalysisFilters(target, [filter('값', 'gte', '20'), filter('지역', 'eq', 'A')]).source
      .rows,
    [target.source.rows[1]]
  );
  assert.equal(
    applyAnalysisFilters(target, [filter('날짜', 'gt', '2025-01-09')]).source.rows.length,
    3
  );
  assert.equal(applyAnalysisFilters(target, [filter('여부', 'eq', '예')]).source.rows.length, 3);
  assert.equal(
    applyAnalysisFilters(target, [filter('지역', 'contains', 'B')]).source.rows.length,
    3
  );
  assert.equal(applyAnalysisFilters(target, [filter('값', 'empty')]).source.rows.length, 1);
  assert.equal(applyAnalysisFilters(target, [filter('값', 'notEmpty')]).source.rows.length, 4);
  assert.deepEqual(target, before);
  assert.throws(() => applyAnalysisFilters(target, [filter('값', 'gte', 'abc')]), /숫자/);
  assert.throws(() => applyAnalysisFilters(target, [filter('날짜', 'eq', 'invalid')]), /날짜/);
  assert.throws(() => applyAnalysisFilters(target, [filter('여부', 'eq', 'invalid')]), /true/);
  assert.throws(() => applyAnalysisFilters(target, [filter('값', 'contains', '1')]), /유형/);
  assert.throws(() => applyAnalysisFilters(target, [filter('값', 'eq', '')]), /조건 값/);
});

test('common filters apply before grouped and distribution analysis, including zero matches', () => {
  const filters = [filter('지역', 'eq', 'A')];
  assert.deepEqual(
    runMissionNoCodeAnalysis(target, {
      type: 'basic',
      groupBy: '지역',
      aggregations: [metric('sum')],
      filters,
    }).rows,
    [['A', 30]]
  );
  assert.deepEqual(
    runMissionNoCodeAnalysis(target, { type: 'distribution', columns: ['지역'], filters }).rows,
    [['A', 2]]
  );
  assert.deepEqual(
    runMissionNoCodeAnalysis(target, {
      type: 'basic',
      aggregations: [metric('sum'), metric('count')],
      filters: [filter('값', 'gt', 100)],
    }).rows,
    [[null, 0]]
  );
});

test('restricted columns and suppressed values remain protected with grouping and filters', () => {
  const protectedTarget = {
    ...target,
    source: { ...target.source, classifications: { 지역: 'identifier' } },
  };
  assert.throws(() => runAnalysisAggregations(protectedTarget, '지역', [metric('sum')]), /그룹/);
  assert.throws(
    () => applyAnalysisFilters(protectedTarget, [filter('지역', 'eq', 'A')]),
    /대상 컬럼/
  );
  assert.deepEqual(runAnalysisAggregations(protectedTarget, '', [metric('sum')]).rows, [
    ['표시 제한'],
  ]);
  const masked = {
    kind: 'linked',
    source: createPreprocessingTable(['값'], [[10], ['표시 제한'], ['']]),
  };
  masked.source.types = { 값: 'integer' };
  assert.deepEqual(runAnalysisAggregations(masked, '', [metric('sum')]).rows, [['표시 제한']]);
  assert.equal(applyAnalysisFilters(masked, [filter('값', 'empty')]).source.rows.length, 1);
});

const multiTarget = {
  kind: 'preprocessed',
  source: createPreprocessingTable(
    ['지역', '기준연도', '구분', '값', '보조값'],
    [
      ['A', 2024, 'X', 10, 1],
      ['A', 2024, 'Y', 20, 2],
      ['B', 2024, 'X', 30, 3],
      ['B', 2024, 'Y', 40, 4],
      ['A', 2025, 'X', 100, 5],
      ['B', 2025, 'X', 200, 6],
    ]
  ),
};

test('queries project selected columns in order after filtering, and reject empty or restricted selections', () => {
  const result = runMissionNoCodeAnalysis(multiTarget, {
    type: 'query',
    columns: ['값', '지역'],
    filters: [filter('구분', 'eq', 'X')],
  });
  assert.deepEqual(result.columns, ['값', '지역']);
  assert.deepEqual(result.rows, [
    [10, 'A'],
    [30, 'B'],
    [100, 'A'],
    [200, 'B'],
  ]);
  assert.throws(
    () => runMissionNoCodeAnalysis(multiTarget, { type: 'query', columns: [] }),
    /하나 이상/
  );
  assert.throws(
    () => runMissionNoCodeAnalysis(multiTarget, { type: 'query', columns: ['지역', '지역'] }),
    /중복/
  );
  const restricted = {
    ...multiTarget,
    source: { ...multiTarget.source, roles: { 값: 'exclude' } },
  };
  assert.throws(
    () => runMissionNoCodeAnalysis(restricted, { type: 'query', columns: ['값'] }),
    /조회할 수 있는 컬럼/
  );
});

test('basic aggregation supports multiple grouping columns and multiple metrics without alias collisions', () => {
  const result = runMissionNoCodeAnalysis(multiTarget, {
    type: 'basic',
    groupBy: ['지역', '구분'],
    aggregations: [metric('sum', '값', '합계'), metric('avg', '보조값', '보조 평균')],
  });
  assert.deepEqual(result.columns, ['지역', '구분', '합계', '보조 평균']);
  assert.deepEqual(result.rows, [
    ['A', 'X', 110, 3],
    ['A', 'Y', 20, 2],
    ['B', 'X', 230, 4.5],
    ['B', 'Y', 40, 4],
  ]);
  assert.throws(
    () => runAnalysisAggregations(multiTarget, ['지역', '지역'], [metric('sum')]),
    /중복/
  );
  assert.throws(
    () => runAnalysisAggregations(multiTarget, ['지역', '구분'], [metric('sum', '값', '구분')]),
    /고유한/
  );
  assert.deepEqual(runAnalysisAggregations(multiTarget, [], [metric('sum')]).rows, [[400]]);
});

test('trend analysis retains its period dimension and aggregates each additional group separately', () => {
  const result = runMissionNoCodeAnalysis(multiTarget, {
    type: 'trend',
    dimension: '기준연도',
    groupBy: ['지역'],
    aggregations: [metric('sum')],
  });
  assert.deepEqual(result.columns, ['기준연도', '지역', 'sum']);
  assert.deepEqual(result.rows, [
    [2024, 'A', 30],
    [2024, 'B', 70],
    [2025, 'A', 100],
    [2025, 'B', 200],
  ]);
  assert.throws(
    () =>
      runMissionNoCodeAnalysis(multiTarget, {
        type: 'trend',
        dimension: '기준연도',
        groupBy: ['기준연도'],
        aggregations: [metric('sum')],
      }),
    /중복/
  );
});

test('regional comparisons calculate gaps within each additional group, rather than mixing years', () => {
  const result = runMissionNoCodeAnalysis(multiTarget, {
    type: 'regional',
    dimension: '지역',
    groupBy: ['기준연도'],
    aggregations: [metric('sum', '값', '합계')],
  });
  assert.deepEqual(result.columns, [
    '지역',
    '기준연도',
    '합계',
    '합계 · 지역 평균 대비 차이',
    '합계 · 차이율 (%)',
  ]);
  const row = (region, year) => result.rows.find(row => row[0] === region && row[1] === year);
  assert.deepEqual(row('A', 2024), ['A', 2024, 30, -20, -40]);
  assert.deepEqual(row('B', 2024), ['B', 2024, 70, 20, 40]);
  assert.equal(row('A', 2025)[3], -50);
  assert.equal(row('B', 2025)[3], 50);
  assert.deepEqual(
    result.regionalGaps.metrics.map(metric => metric.mean).sort((a, b) => a - b),
    [50, 150]
  );
});

test('additional grouping does not bypass minimum group sizes for personal data', () => {
  const personal = { ...multiTarget, source: { ...multiTarget.source, dataUnit: 'individual' } };
  const result = runMissionNoCodeAnalysis(personal, {
    type: 'basic',
    groupBy: ['지역', '구분'],
    aggregations: [metric('sum')],
  });
  assert.ok(result.rows.every(row => row[2] === '표시 제한'));
});

test('saved analysis conditions compare multi-column groups by value and accept legacy single-column groups', () => {
  const run = {
    targetId: 'target',
    fingerprint: 'v1',
    analysisType: 'basic',
    groupBy: ['지역', '구분'],
  };
  const workspace = {
    selection: { id: 'target', fingerprint: 'v1' },
    analysisType: 'basic',
    groupBy: ['지역', '구분'],
  };
  assert.equal(analysisWorkspaceMatchesRun(workspace, run), true);
  assert.equal(analysisWorkspaceMatchesRun({ ...workspace, groupBy: ['지역'] }, run), false);
  assert.equal(
    analysisWorkspaceMatchesRun({ ...workspace, groupBy: ['지역'] }, { ...run, groupBy: '지역' }),
    true
  );
});

test('grouped chart defaults use metrics rather than numeric grouping keys and distinguish combinations', () => {
  const result = runMissionNoCodeAnalysis(multiTarget, {
    type: 'basic',
    groupBy: ['지역', '기준연도'],
    aggregations: [metric('sum')],
  });
  const run = { analysisType: 'basic', groupBy: ['지역', '기준연도'], result };
  assert.deepEqual(
    getAnalysisNumericColumns(result).map(option => option.label),
    ['sum']
  );
  assert.deepEqual(getAnalysisDefaultAxes(run), { xColumn: '0', yColumn: '2' });
  assert.deepEqual(
    getAnalysisChartSeries(run).points.map(point => point.label),
    ['A · 2024', 'B · 2024', 'A · 2025', 'B · 2025']
  );
});
