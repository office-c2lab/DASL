import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  applyAnalysisFilters,
  runAnalysisAggregations,
  validateAnalysisAggregations,
} from '../src/pages/student/missions/analysis/missionAnalysisConditions.js';
import { runMissionNoCodeAnalysis } from '../src/pages/student/missions/analysis/missionNoCodeAnalysis.js';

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
