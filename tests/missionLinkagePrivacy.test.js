import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  runMissionLinkage,
  createLinkageConfig,
  getLinkageBasicStatistics,
  compareLinkageMetrics,
  updateLinkageMetric,
  getLinkageKeyErrors,
  describeLinkageMetric,
} from '../src/pages/student/missions/linkage/missionLinkageEngine.js';
import { getLinkageColumnOptions } from '../src/pages/student/missions/linkage/missionLinkageColumns.js';
import {
  LINKAGE_PRIVACY_VERSION,
  SUPPRESSED_LINKAGE_CELL,
} from '../src/pages/student/missions/linkage/missionLinkagePrivacy.js';
import { getLinkageSourceChanges } from '../src/pages/student/missions/linkage/missionLinkageState.js';

const input = (id, rows, extra = {}) => ({
  ...createPreprocessingTable(['그룹', '값', '식별정보'], rows),
  id,
  name: id,
  versionId: 'v1',
  fileAssetId: `${id}-file`,
  fingerprint: id,
  ...extra,
});
const rows = (group, count, value = 10) =>
  Array.from({ length: count }, (_, index) => [group, value, `person-${index}`]);
function config(inputs, fn = 'sum') {
  const draft = createLinkageConfig(inputs);
  draft.keys = [
    {
      id: 'group',
      baseColumn: '그룹',
      targets: Object.fromEntries(inputs.slice(1).map(item => [item.id, '그룹'])),
    },
  ];
  draft.aggregations = Object.fromEntries(
    inputs.map(item => [item.id, [{ column: '값', fn, alias: `${item.id} 집계` }]])
  );
  return draft;
}

test('only groups with at least five contributors are published, including the exact threshold', () => {
  const inputs = [
    input('a', [...rows('small', 4), ...rows('safe', 5)]),
    input('b', [...rows('small', 5), ...rows('safe', 5, 20)]),
  ];
  const result = runMissionLinkage(inputs, config(inputs));
  assert.deepEqual(result.rows, [
    ['small', SUPPRESSED_LINKAGE_CELL, 50],
    ['safe', 50, 100],
  ]);
  assert.equal(result.privacyVersion, LINKAGE_PRIVACY_VERSION);
  assert.equal(result.minimumGroupSize, 5);
  assert.equal(result.suppressedCells, 1);
  assert.equal(JSON.stringify(result).includes('metricValues'), false);
  assert.equal(JSON.stringify(result).includes('aggregates'), false);
  const stats = getLinkageBasicStatistics(result);
  assert.equal(stats[1].mean, 50);
  assert.equal(stats[1].suppressed, 1);
  assert.equal(stats[1].missing, 0);
  const comparison = compareLinkageMetrics(result, 1, 'a 집계', 'b 집계');
  assert.equal(comparison[0].difference, SUPPRESSED_LINKAGE_CELL);
  assert.equal(comparison[0].ratio, SUPPRESSED_LINKAGE_CELL);
  assert.equal(comparison[1].difference, 50);
  assert.equal(comparison[1].ratio, 2);
});

test('few valid values and small distinct counts suppress related source metrics as well', () => {
  const table = input('a', [...rows('A', 4), ['A', '', 'unique']]);
  const draft = config([table]);
  draft.aggregations.a.push({ column: '__rows__', fn: 'count', alias: '행 수' });
  assert.deepEqual(runMissionLinkage([table], draft).rows[0], [
    'A',
    SUPPRESSED_LINKAGE_CELL,
    SUPPRESSED_LINKAGE_CELL,
  ]);
  const repeated = input('a', rows('A', 10));
  const distinct = config([repeated], 'countDistinct');
  assert.equal(runMissionLinkage([repeated], distinct).rows[0][1], SUPPRESSED_LINKAGE_CELL);
});

test('personal identifiers are blocked in selectors and runtime keys and metrics', () => {
  const table = input('a', rows('A', 5), { classifications: { 식별정보: 'identifier' } });
  const draft = config([table]);
  assert.equal(
    getLinkageColumnOptions([table], draft, 0, 'a').find(option => option.value === '식별정보')
      .disabled,
    true
  );
  const badKey = { ...draft, keys: [{ baseColumn: '식별정보', targets: {} }] };
  assert.match(getLinkageKeyErrors([table], badKey)[0], /개인 식별/);
  assert.throws(() => runMissionLinkage([table], badKey), /개인 식별/);
  draft.aggregations.a[0].column = '식별정보';
  draft.aggregations.a[0].fn = 'countDistinct';
  assert.throws(() => runMissionLinkage([table], draft), /개인 식별/);
  const roles = { ...table, classifications: {}, roles: { 식별정보: 'identifier' } };
  assert.throws(() => runMissionLinkage([roles], draft), /개인 식별/);
});

test('composite individual keys are rejected even without using a direct identifier', () => {
  const table = input(
    'a',
    Array.from({ length: 5 }, (_, i) => [`group${i}`, i, `id${i}`]),
    { dataUnit: 'individual' }
  );
  assert.throws(() => runMissionLinkage([table], config([table])), /개인 단위 직접 연계/);
  const quasi = { ...table, dataUnit: undefined, classifications: { 그룹: 'quasiIdentifier' } };
  assert.throws(() => runMissionLinkage([quasi], config([quasi])), /개인 단위 직접 연계/);
  const aggregated = input('a', rows('group', 5), { dataUnit: 'individual' });
  assert.equal(runMissionLinkage([aggregated], config([aggregated])).rows[0][1], 50);
});

test('single prepared dataset may run grouped analysis and initial metrics stay empty', () => {
  const table = input('a', rows('A', 5));
  const empty = createLinkageConfig([table]);
  assert.deepEqual(empty.aggregations.a[0], {
    id: 'a-metric-1',
    column: '',
    fn: '',
    alias: '',
    aliasEdited: false,
  });
  assert.throws(() => runMissionLinkage([table], empty), /집계 함수/);
  assert.deepEqual(runMissionLinkage([table], config([table])).rows, [['A', 50]]);
  const missing = input('a', rows(null, 5));
  assert.deepEqual(runMissionLinkage([missing], config([missing])).rows, [[null, 50]]);
});

test('generated aliases follow metric changes while manually edited and legacy aliases survive', () => {
  const initial = { column: '', fn: '', alias: '', aliasEdited: false };
  const chosen = updateLinkageMetric(initial, { column: '값', fn: 'sum' });
  assert.equal(chosen.alias, '값 합계');
  assert.equal(updateLinkageMetric(chosen, { fn: 'avg' }).alias, '값 평균');
  const custom = updateLinkageMetric(chosen, { alias: '직접 정한 이름', aliasEdited: true });
  assert.equal(updateLinkageMetric(custom, { fn: 'avg' }).alias, '직접 정한 이름');
  assert.equal(
    updateLinkageMetric({ column: '값', fn: 'sum', alias: '기존 이름' }, { fn: 'avg' }).alias,
    '기존 이름'
  );
  assert.match(describeLinkageMetric(chosen, ['그룹']), /그룹별 값의 합계를 계산합니다/);
});

test('version and preprocessing changes are distinguished before rerunning historical conditions', () => {
  const table = input('a', rows('A', 5));
  const old = { sources: [{ ...table }] };
  assert.deepEqual(getLinkageSourceChanges(old, [table]), []);
  assert.match(getLinkageSourceChanges(old, [{ ...table, versionId: 'v2' }])[0], /버전/);
  assert.match(getLinkageSourceChanges(old, [{ ...table, fileAssetId: 'new' }])[0], /원본 파일/);
  assert.match(getLinkageSourceChanges(old, [{ ...table, fingerprint: 'new' }])[0], /전처리/);
});
