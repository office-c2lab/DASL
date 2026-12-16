import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPreprocessingTable,
  applyPreprocessingOperation,
  replayPreprocessing,
  countMissingValues,
  convertPreprocessingValue,
  getPreprocessingSourceId,
  getCurrentPreprocessingSession,
  getPreprocessingColumnSummary,
  revisePreprocessingOperations,
  togglePreprocessingOperation,
  resetPreprocessingOperations,
} from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';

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

test('compact missing-row removal checks all columns and stays compatible with undo and replay', () => {
  const sourceColumns = ['지역', '값'];
  const sourceRows = [
    ['A', 1],
    ['', 2],
    ['B', null],
    ['C', 3],
    ['C', 3],
  ];
  const before = structuredClone(sourceRows);
  const operations = [
    { kind: 'missing', column: '__all__', method: 'remove' },
    { kind: 'duplicate', column: '__all__', method: 'remove' },
  ];
  const result = replayPreprocessing(sourceColumns, sourceRows, operations);
  assert.deepEqual(result.rows, [
    ['A', 1],
    ['C', 3],
  ]);
  assert.deepEqual(
    result.history.map(item => item.affected),
    [2, 1]
  );
  assert.deepEqual(result.rowIds, [0, 3]);
  const undone = togglePreprocessingOperation(sourceColumns, sourceRows, operations, 0);
  assert.deepEqual(
    replayPreprocessing(sourceColumns, sourceRows, undone.operations).rowIds,
    [0, 1, 2, 3]
  );
  assert.throws(
    () =>
      replayPreprocessing(sourceColumns, sourceRows, [
        { kind: 'missing', column: '__all__', method: 'mean' },
      ]),
    /대상 컬럼/
  );
  assert.deepEqual(sourceRows, before);
});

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
  assert.equal(apply(op, constant).history[0].affected, 0);
  assert.throws(() => apply({ ...op, criterion: 'zscore' }, constant), /탐지 기준/);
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
  assert.equal(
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

test('missing-value replacement validates inferred numeric, date, boolean and empty column types', () => {
  const numeric = createPreprocessingTable(['수치'], [[10], [null], [20]]);
  const replace = { kind: 'missing', column: '수치', method: 'replace', value: '오류' };
  assert.throws(() => apply(replace, numeric), /정수/);
  assert.equal(apply({ ...replace, value: '1,234' }, numeric).rows[1][0], 1234);
  assert.throws(() => apply({ ...replace, value: '1.2' }, numeric), /정수/);
  const dates = createPreprocessingTable(['날짜'], [['2025-01-01'], ['']]);
  assert.throws(
    () => apply({ ...replace, column: '날짜', value: '2025-02-29' }, dates),
    /유효하지/
  );
  const booleans = createPreprocessingTable(['사용여부'], [[true], [false], ['']]);
  assert.equal(
    apply({ ...replace, column: '사용여부', value: '아니오' }, booleans).rows[2][0],
    false
  );
  assert.throws(() => apply({ ...replace, column: '사용여부' }, booleans), /논리 값/);
  const empty = createPreprocessingTable(['빈컬럼'], [[null]]);
  assert.throws(() => apply({ ...replace, column: '빈컬럼', value: '10' }, empty), /유형을 먼저/);
  const typed = apply({ kind: 'type', column: '빈컬럼', type: 'integer' }, empty);
  assert.equal(apply({ ...replace, column: '빈컬럼', value: '10' }, typed).rows[0][0], 10);
});

test('filters compare numbers, dates, booleans and identifiers according to their column types', () => {
  const filter = (table, column, operator, value) =>
    apply({ kind: 'filter', column, operator, value }, table).rowIds;
  const numeric = createPreprocessingTable(['금액'], [['1,000'], ['1000.0'], [2000], [null]]);
  assert.deepEqual(filter(numeric, '금액', 'eq', '1000'), [0, 1]);
  assert.deepEqual(filter(numeric, '금액', 'ne', '1000'), [2]);
  assert.throws(() => filter(numeric, '금액', 'contains', '1'), /사용할 수 없는/);
  const dates = createPreprocessingTable(['날짜'], [['2025/1/2'], ['2025-01-10'], [null]]);
  assert.deepEqual(filter(dates, '날짜', 'eq', '2025-01-02'), [0]);
  assert.deepEqual(filter(dates, '날짜', 'gt', '2025-01-02'), [1]);
  assert.throws(() => filter(dates, '날짜', 'eq', '2025-02-29'), /유효하지/);
  const codes = createPreprocessingTable(['식별코드'], [['001'], ['1'], [null]]);
  assert.deepEqual(filter(codes, '식별코드', 'eq', '001'), [0]);
  assert.deepEqual(filter(codes, '식별코드', 'eq', '1'), [1]);
  const boolean = createPreprocessingTable(['사용여부'], [[true], [false], ['예'], [null]]);
  assert.deepEqual(filter(boolean, '사용여부', 'eq', '1'), [0, 2]);
  assert.throws(() => filter(boolean, '사용여부', 'gt', '1'), /사용할 수 없는/);
});

test('editing or deleting an operation reruns all dependent operations atomically', () => {
  const source = [['1'], ['2'], ['3']];
  const operations = [
    { kind: 'type', column: '값', type: 'integer' },
    { kind: 'filter', column: '값', operator: 'gte', value: '2' },
  ];
  const original = JSON.stringify(operations);
  const changed = revisePreprocessingOperations(['값'], source, operations, 1, {
    ...operations[1],
    value: '3',
  });
  assert.deepEqual(changed.result.rows, [[3]]);
  assert.equal(changed.operations.length, 2);
  assert.deepEqual(revisePreprocessingOperations(['값'], source, operations, 1).result.rows, [
    [1],
    [2],
    [3],
  ]);
  const dependent = [
    { kind: 'type', column: '값', type: 'text' },
    { kind: 'filter', column: '값', operator: 'contains', value: '1' },
  ];
  assert.throws(
    () => revisePreprocessingOperations(['값'], source, dependent, 0),
    /1번 작업.*사용할 수 없는/
  );
  assert.throws(
    () =>
      revisePreprocessingOperations(['값'], source, dependent, 0, {
        kind: 'type',
        column: '값',
        type: 'integer',
      }),
    /2번 작업.*사용할 수 없는/
  );
  assert.equal(JSON.stringify(operations), original);
});

test('target summaries use the selected criterion and the current transformed rows', () => {
  const table = createPreprocessingTable(['값'], [[10], [11], [12], [13], [1000], [null]]);
  const summary = getPreprocessingColumnSummary(table, '값', 'iqr');
  assert.equal(summary.missing, 1);
  assert.equal(summary.outliers, 1);
  assert.equal(summary.total, 6);
  const transformed = apply({ kind: 'missing', column: '값', method: 'remove' }, table);
  assert.equal(getPreprocessingColumnSummary(transformed, '값').missing, 0);
  assert.equal(getPreprocessingColumnSummary(initial(), '지역').outliers, null);
});

test('current-session lookup supports old execution-based signatures without discarding registered work', () => {
  const dataset = {
    currentVersionId: 'v1',
    versions: [{ id: 'v1', fileAssetId: 'file1', columns }],
  };
  const state = { profilingReviews: { key: { runId: 'legacy-run' } } };
  const signature = JSON.parse(getPreprocessingSourceId(dataset, 'key', state));
  signature[3] = 'legacy-run';
  const session = { sourceId: JSON.stringify(signature), operations: [], completed: true };
  state.preprocessingSessions = { key: session };
  assert.equal(getCurrentPreprocessingSession(dataset, 'key', state), session);
});

test('undo keeps the command in history and redo restores its original position and exact results', () => {
  const operations = [
    { kind: 'type', column: '기준연도', type: 'integer' },
    { kind: 'missing', column: '비고', method: 'replace', value: '해당 없음' },
    { kind: 'filter', column: '인구', operator: 'gte', value: '11' },
  ];
  const original = replayPreprocessing(columns, rows, operations);
  const undone = togglePreprocessingOperation(columns, rows, operations, 1);
  assert.equal(undone.operations.length, 3);
  assert.equal(undone.operations[1].reverted, true);
  assert.equal(undone.result.history[1].reverted, true);
  assert.equal(countMissingValues(columns, undone.result.rows), 1);
  assert.deepEqual(undone.result.rowIds, original.rowIds);
  assert.equal(operations[1].reverted, undefined);
  const persisted = JSON.parse(JSON.stringify(undone.operations));
  const redone = togglePreprocessingOperation(columns, rows, persisted, 1);
  assert.equal(redone.operations[1].reverted, false);
  assert.deepEqual(redone.result.rows, original.rows);
  assert.deepEqual(redone.result.rowIds, original.rowIds);
  assert.equal(redone.result.history[1].detail, original.history[1].detail);
});

test('multiple undo/redo commands survive appended operations and replay in their original order', () => {
  let operations = [
    { kind: 'missing', column: '비고', method: 'replace', value: '대체' },
    { kind: 'filter', column: '지역', operator: 'ne', value: 'B' },
  ];
  operations = togglePreprocessingOperation(columns, rows, operations, 0).operations;
  operations = togglePreprocessingOperation(columns, rows, operations, 1).operations;
  let result = replayPreprocessing(columns, rows, operations);
  assert.equal(result.history.length, 2);
  assert.equal(result.rows.length, rows.length);
  assert.equal(countMissingValues(columns, result.rows), 2);
  operations.push({ kind: 'role', column: '지역', role: 'dimension' });
  operations = togglePreprocessingOperation(columns, rows, operations, 1).operations;
  result = togglePreprocessingOperation(columns, rows, operations, 0).result;
  assert.equal(result.rows.length, rows.length - 1);
  assert.equal(result.roles.지역, 'dimension');
  assert.equal(countMissingValues(columns, result.rows), 0);
});

test('failed undo or redo leaves the saved command sequence intact', () => {
  const operations = [
    { kind: 'type', column: '인구', type: 'text' },
    { kind: 'filter', column: '인구', operator: 'contains', value: '1' },
  ];
  const snapshot = JSON.stringify(operations);
  assert.throws(() => togglePreprocessingOperation(columns, rows, operations, 0), /사용할 수 없는/);
  assert.equal(JSON.stringify(operations), snapshot);
  const pending = [
    { kind: 'type', column: '인구', type: 'text', reverted: true },
    { kind: 'missing', column: '인구', method: 'mean' },
  ];
  const pendingSnapshot = JSON.stringify(pending);
  assert.throws(() => togglePreprocessingOperation(columns, rows, pending, 0), /숫자 컬럼/);
  assert.equal(JSON.stringify(pending), pendingSnapshot);
});

test('reset restores source rows, types and roles without removing any history entries', () => {
  const operations = [
    { kind: 'role', column: '지역', role: 'dimension' },
    { kind: 'type', column: '기준연도', type: 'integer' },
    { kind: 'missing', column: '비고', method: 'replace', value: '대체' },
    { kind: 'filter', column: '지역', operator: 'ne', value: 'A' },
  ];
  const before = JSON.stringify(operations);
  const reset = resetPreprocessingOperations(columns, rows, operations);
  assert.equal(reset.operations.length, 5);
  assert.equal(reset.result.history.length, 5);
  assert.equal(reset.result.history.at(-1).kind, 'reset');
  assert.equal(reset.result.history.at(-1).label, '원본으로 초기화');
  assert.deepEqual(reset.result.rows, initial().rows);
  assert.deepEqual(reset.result.rowIds, initial().rowIds);
  assert.deepEqual(reset.result.roles, {});
  assert.deepEqual(reset.result.types, {});
  assert.deepEqual(reset.result.markedCells, []);
  assert.equal(JSON.stringify(operations), before);
});

test('reset can be undone and reapplied after reloading the stored command sequence', () => {
  const operations = [{ kind: 'missing', column: '비고', method: 'replace', value: '대체' }];
  const expected = replayPreprocessing(columns, rows, operations);
  const reset = resetPreprocessingOperations(columns, rows, operations);
  const reloaded = JSON.parse(JSON.stringify(reset.operations));
  const undone = togglePreprocessingOperation(columns, rows, reloaded, 1);
  assert.deepEqual(undone.result.rows, expected.rows);
  assert.equal(undone.result.history[1].reverted, true);
  const redone = togglePreprocessingOperation(columns, rows, undone.operations, 1);
  assert.deepEqual(redone.result.rows, initial().rows);
  assert.equal(redone.result.history.length, 2);
});

test('new operations start from source after reset and repeated resets retain the full history', () => {
  const operations = [{ kind: 'filter', column: '지역', operator: 'eq', value: '없는 지역' }];
  assert.equal(replayPreprocessing(columns, rows, operations).rows.length, 0);
  const reset = resetPreprocessingOperations(columns, rows, operations);
  const next = [...reset.operations, { kind: 'missing', column: '비고', method: 'remove' }];
  assert.equal(replayPreprocessing(columns, rows, next).rows.length, 4);
  const secondReset = resetPreprocessingOperations(columns, rows, next);
  assert.equal(secondReset.result.rows.length, 6);
  assert.equal(secondReset.result.history.length, 4);
  assert.equal(secondReset.result.history.filter(item => item.kind === 'reset').length, 2);
  const undoSecondReset = togglePreprocessingOperation(columns, rows, secondReset.operations, 3);
  assert.equal(undoSecondReset.result.rows.length, 4);
});
