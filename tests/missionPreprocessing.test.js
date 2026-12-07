import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPreprocessingTable,
  applyPreprocessingOperation,
  replayPreprocessing,
  countMissingValues,
  convertPreprocessingValue,
  getPreprocessingSourceId,
} from '../src/pages/student/missions/missionPreprocessing.js';

const columns = ['지역', '기준연도', '인구', '비고'];
const rows = [
  ['A', '2025', 10, ''],
  ['B', '2025', 11, null],
  ['C', '2025', 12, '정상'],
  ['D', '2025', 13, '정상'],
  ['E', '2025', 1000, '정상'],
  ['E', '2025', 1000, '정상'],
];
const initial = () => createPreprocessingTable(columns, rows);
const apply = (operation, table = initial()) => applyPreprocessingOperation(table, operation);

test('missing replacement and row removal are cumulative, preserve source, and keep original row identities', () => {
  const original = initial();
  const replaced = apply(
    { kind: 'missing', column: '비고', method: 'replace', value: '해당 없음' },
    original
  );
  assert.equal(countMissingValues(columns, replaced.rows), 0);
  assert.equal(replaced.rows[0][3], '해당 없음');
  assert.equal(original.rows[0][3], '');
  assert.equal(rows[0][3], '');
  const filtered = apply({ kind: 'filter', column: '지역', operator: 'ne', value: 'B' }, replaced);
  assert.deepEqual(filtered.rowIds, [0, 2, 3, 4, 5]);
  assert.equal(filtered.history.length, 2);
  const removed = apply({ kind: 'missing', column: '비고', method: 'remove' });
  assert.deepEqual(removed.rowIds, [2, 3, 4, 5]);
});

test('mean and median imputation reject mixed text and retain declared types', () => {
  const input = createPreprocessingTable(['수치'], [[1], [2], [6], ['']]);
  assert.equal(apply({ kind: 'missing', column: '수치', method: 'mean' }, input).rows[3][0], 3);
  assert.equal(apply({ kind: 'missing', column: '수치', method: 'median' }, input).rows[3][0], 2);
  assert.throws(() => apply({ kind: 'missing', column: '비고', method: 'mean' }), /숫자 컬럼/);
  const numeric = apply({ kind: 'type', column: '기준연도', type: 'integer' });
  numeric.rows[0][1] = null;
  assert.equal(
    apply({ kind: 'missing', column: '기준연도', method: 'replace', value: '2026' }, numeric)
      .rows[0][1],
    2026
  );
  assert.throws(
    () => apply({ kind: 'missing', column: '기준연도', method: 'replace', value: '문자' }, numeric),
    /정수/
  );
});

test('type conversion is atomic, accepts grouped numbers and rejects fractional or unsafe integers and invalid dates', () => {
  const converted = apply({ kind: 'type', column: '기준연도', type: 'integer' });
  assert.equal(converted.rows[0][1], 2025);
  assert.equal(rows[0][1], '2025');
  assert.equal(converted.types.기준연도, 'integer');
  assert.equal(convertPreprocessingValue('1,234', 'integer'), 1234);
  assert.equal(convertPreprocessingValue('', 'integer'), '');
  assert.throws(() => convertPreprocessingValue('1.5', 'integer'), /정수/);
  assert.throws(() => convertPreprocessingValue('9007199254740993', 'integer'), /정수/);
  assert.throws(() => convertPreprocessingValue('2025-02-29', 'date'), /유효하지/);
  assert.equal(convertPreprocessingValue('2024-02-29', 'date'), '2024-02-29');
  const source = createPreprocessingTable(['값'], [['12'], ['잘못된 값']]);
  assert.throws(() => apply({ kind: 'type', column: '값', type: 'integer' }, source));
  assert.deepEqual(source.rows, [['12'], ['잘못된 값']]);
});

test('outlier checking marks cells without modifying rows; removal and clipping use IQR bounds', () => {
  const source = createPreprocessingTable(['값'], [[10], [11], [12], [13], [1000], [null]]);
  const op = { kind: 'outlier', column: '값', criterion: 'iqr', method: 'check' };
  const checked = apply(op, source);
  assert.deepEqual(checked.rows, source.rows);
  assert.deepEqual(checked.markedCells, ['4:0']);
  assert.deepEqual(apply({ ...op, method: 'remove' }, source).rowIds, [0, 1, 2, 3, 5]);
  assert.equal(apply({ ...op, method: 'cap' }, source).rows[4][0], 16);
  assert.throws(() => apply({ ...op, column: '비고' }), /숫자 컬럼/);
  assert.throws(() => apply(op, createPreprocessingTable(['값'], [[1], [2]])), /4개 이상/);
  const constant = createPreprocessingTable(
    ['값'],
    Array.from({ length: 5 }, () => [3])
  );
  assert.equal(apply({ ...op, criterion: 'zscore' }, constant).history[0].affected, 0);
});

test('duplicates can be inspected or removed by all columns or one column, keeping the first row', () => {
  const check = { kind: 'duplicate', column: '__all__', method: 'check' };
  const result = apply(check);
  assert.equal(result.rows.length, 6);
  assert.deepEqual(result.markedCells, ['5:0', '5:1', '5:2', '5:3']);
  assert.deepEqual(apply({ ...check, method: 'remove' }).rowIds, [0, 1, 2, 3, 4]);
  assert.deepEqual(apply({ ...check, column: '기준연도', method: 'remove' }).rowIds, [0]);
  assert.throws(() => apply({ ...check, column: '삭제된 컬럼' }), /중복 판단/);
});

test('filters support comparisons and text matching, reject missing numeric conditions, and allow an empty result', () => {
  assert.deepEqual(
    apply({ kind: 'filter', column: '인구', operator: 'gte', value: '12' }).rowIds,
    [2, 3, 4, 5]
  );
  assert.deepEqual(
    apply({ kind: 'filter', column: '지역', operator: 'contains', value: 'A' }).rowIds,
    [0]
  );
  assert.equal(
    apply({ kind: 'filter', column: '지역', operator: 'eq', value: '없는 지역' }).rows.length,
    0
  );
  assert.throws(
    () => apply({ kind: 'filter', column: '인구', operator: 'gt', value: 'abc' }),
    /숫자/
  );
  assert.throws(
    () => apply({ kind: 'filter', column: '인구', operator: 'eq', value: '  ' }),
    /조건 값/
  );
});

test('stored operation replay restores roles, types and results; removing operations restores previous results', () => {
  const operations = [
    { kind: 'role', column: '지역', role: 'dimension' },
    { kind: 'type', column: '기준연도', type: 'integer' },
    { kind: 'missing', column: '비고', method: 'remove' },
  ];
  const replayed = replayPreprocessing(columns, rows, JSON.parse(JSON.stringify(operations)));
  assert.equal(replayed.roles.지역, 'dimension');
  assert.equal(replayed.types.기준연도, 'integer');
  assert.equal(replayed.rows.length, 4);
  assert.equal(replayPreprocessing(columns, rows, operations.slice(0, -1)).rows.length, 6);
  assert.deepEqual(replayPreprocessing(columns, rows).rows, initial().rows);
});

test('preprocessing provenance changes when source files or registered reviews change', () => {
  const dataset = {
    currentVersionId: 'v1',
    versions: [{ id: 'v1', fileAssetId: 'file1', columns }],
  };
  const state = { profilingReviews: { key: { runId: 'run1' } } };
  const original = getPreprocessingSourceId(dataset, 'key', state);
  assert.notEqual(
    getPreprocessingSourceId(dataset, 'key', { profilingReviews: { key: { runId: 'run2' } } }),
    original
  );
  assert.notEqual(
    getPreprocessingSourceId(
      { ...dataset, versions: [{ ...dataset.versions[0], fileAssetId: 'file2' }] },
      'key',
      state
    ),
    original
  );
});
