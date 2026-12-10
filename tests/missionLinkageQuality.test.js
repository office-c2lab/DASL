import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  createLinkageConfig,
  runMissionLinkage,
} from '../src/pages/student/missions/linkage/missionLinkageEngine.js';
import {
  getLinkageResultReadiness,
  getSingleDatasetSkipReadiness,
  getLinkageAggregationWarning,
} from '../src/pages/student/missions/linkage/missionLinkageQuality.js';
import { previewLinkageConditions } from '../src/pages/student/missions/linkage/missionLinkagePreviewState.js';
import { SUPPRESSED_LINKAGE_CELL } from '../src/pages/student/missions/linkage/missionLinkagePrivacy.js';

const input = (id, region, count = 5) => ({
  ...createPreprocessingTable(
    ['지역', '값'],
    Array.from({ length: count }, () => [region, 10])
  ),
  id,
  name: id,
});
function configFor(inputs) {
  const config = createLinkageConfig(inputs);
  config.aggregations = Object.fromEntries(
    inputs.map(item => [item.id, [{ column: '__rows__', fn: 'count', alias: `${item.id} 개수` }]])
  );
  return config;
}

test('zero matched rows and empty source data cannot be completed and explain the cause', () => {
  const inputs = [input('a', 'A'), input('b', 'B')];
  const config = configFor(inputs);
  const result = runMissionLinkage(inputs, config);
  const quality = getLinkageResultReadiness(result, config);
  assert.equal(result.rows.length, 0);
  assert.equal(quality.canComplete, false);
  assert.match(quality.message, /공통 연결 조건/);
  const emptyInputs = [inputs[0], input('b', 'B', 0)];
  assert.match(
    getLinkageResultReadiness(runMissionLinkage(emptyInputs, config), config).message,
    /b에 처리할 데이터가 없습니다/
  );
});

test('suppressed or missing metrics allow completion with guidance, while finite zero is valid', () => {
  const inputs = [input('a', 'A', 1), input('b', 'A', 1)];
  const config = configFor(inputs);
  const result = runMissionLinkage(inputs, config);
  const quality = getLinkageResultReadiness(result, config);
  assert.equal(quality.canComplete, true);
  assert.match(quality.message, /표시 제한/);
  const publicResult = { ...result, rows: [['A', 0, null]] };
  const partial = getLinkageResultReadiness(publicResult, config);
  assert.equal(partial.canComplete, true);
  assert.match(partial.message, /일부 지표/);
  assert.equal(
    getLinkageResultReadiness({ ...result, rows: [['A', null, null]] }, config).canComplete,
    true
  );
  assert.equal(
    getLinkageResultReadiness(
      { ...result, rows: [['A', SUPPRESSED_LINKAGE_CELL, SUPPRESSED_LINKAGE_CELL]] },
      config
    ).canComplete,
    true
  );
});

test('condition preview validates metadata without reading any data rows', () => {
  const inputs = [input('a', 'A'), input('b', 'A')];
  const config = configFor(inputs);
  for (const item of inputs)
    Object.defineProperty(item, 'rows', {
      get() {
        throw new Error('실제 연산에서만 데이터 행을 읽습니다.');
      },
    });
  assert.deepEqual(previewLinkageConditions(inputs, config), { valid: true, error: '' });
  assert.throws(() => runMissionLinkage(inputs, config), /실제 연산에서만/);
  const empty = configFor(inputs);
  empty.aggregations.a[0].column = '';
  assert.equal(previewLinkageConditions(inputs, empty).valid, false);
});

test('single dataset skip requires nonempty allowed analysis data', () => {
  const table = input('a', 'A');
  assert.equal(getSingleDatasetSkipReadiness(table).allowed, true);
  assert.equal(getSingleDatasetSkipReadiness({ ...table, rows: [] }).allowed, false);
  assert.equal(
    getSingleDatasetSkipReadiness({ ...table, roles: { 지역: 'identifier', 값: 'exclude' } })
      .allowed,
    false
  );
  assert.equal(getSingleDatasetSkipReadiness({ ...table, rows: [[null, '']] }).allowed, false);
});

test('year sums and averages and rate sums and averages show contextual guidance', () => {
  for (const fn of ['sum', 'avg'])
    assert.match(getLinkageAggregationWarning({}, { column: '기준연도', fn }), /연도/);
  assert.equal(getLinkageAggregationWarning({}, { column: '기준연도', fn: 'max' }), '');
  assert.match(getLinkageAggregationWarning({}, { column: '이용률', fn: 'sum' }), /단순 합산/);
  assert.match(getLinkageAggregationWarning({}, { column: '이용률', fn: 'avg' }), /분모/);
  assert.equal(getLinkageAggregationWarning({}, { column: '총인구', fn: 'sum' }), '');
});
