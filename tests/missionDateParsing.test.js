import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDataDate } from '../src/services/profiling/parseDataDate.js';
import { detectColumnType } from '../src/services/profiling/profilingTypes.js';
import {
  convertPreprocessingValue,
  createPreprocessingTable,
  applyPreprocessingOperation,
  replayPreprocessing,
  resetPreprocessingOperations,
} from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import { runMissionLinkage } from '../src/pages/student/missions/linkage/missionLinkageEngine.js';

test('shared date parser handles compact dates, leap dates, time zones and rejects calendar rollover', () => {
  for (const value of [
    '2024-2-29',
    '2024/02/29',
    '2024.2.29',
    '20240229',
    '2024-02-29T09:00:00+09:00',
    new Date('2024-02-29T00:00:00Z'),
  ]) {
    assert.equal(parseDataDate(value), Date.parse('2024-02-29T00:00:00Z'));
    assert.equal(convertPreprocessingValue(value, 'date'), '2024-02-29');
  }
  for (const value of [
    '2025-02-29',
    '2024-04-31',
    '2024-00-01',
    '2024-01-01T24:00',
    '2024-01-01T00:60',
    new Date('invalid'),
    20240229,
  ]) {
    assert.equal(parseDataDate(value), null);
    assert.throws(() => convertPreprocessingValue(value, 'date'), /유효하지/);
  }
});

test('inference, preprocessing comparison and linkage agree on timestamp equivalence', () => {
  const values = ['2024/2/29 09:00+09:00', '2024-02-29T00:00:00Z'];
  assert.equal(detectColumnType('날짜', values).typeFamily, 'date');
  const table = createPreprocessingTable(
    ['날짜', '값'],
    values.map(value => [value, 10])
  );
  const filtered = applyPreprocessingOperation(table, {
    kind: 'filter',
    column: '날짜',
    operator: 'eq',
    value: '2024-02-29',
  });
  assert.equal(filtered.rows.length, 2);
  const input = {
    ...table,
    id: 'a',
    name: 'a',
    rows: [...table.rows, ...table.rows, ...table.rows],
  };
  const result = runMissionLinkage([input], {
    datasetIds: ['a'],
    baseDatasetId: 'a',
    joinType: 'inner',
    keys: [{ baseColumn: '날짜', targets: {} }],
    aggregations: { a: [{ fn: 'sum', column: '값', alias: '합계' }] },
  });
  assert.deepEqual(result.rows, [['2024-02-29T00:00:00.000Z', 60]]);
});

test('reset recovers from invalid or removed-column historical commands without deleting conditions', () => {
  const columns = ['값'];
  const rows = [[1], [2]];
  const broken = [
    { kind: 'missing', column: '삭제된 컬럼', method: 'remove' },
    { kind: 'unknown', column: '값' },
  ];
  assert.throws(() => replayPreprocessing(columns, rows, broken));
  const reset = resetPreprocessingOperations(columns, rows, broken);
  assert.deepEqual(reset.operations.slice(0, 2), broken);
  assert.equal(reset.result.history.length, 3);
  assert.equal(reset.result.history[0].skippedByReset, true);
  assert.deepEqual(reset.result.rows, rows);
  assert.deepEqual(
    replayPreprocessing(columns, rows, JSON.parse(JSON.stringify(reset.operations))).rows,
    rows
  );
});

test('reset keeps the earlier valid work conditions and execution details in history', () => {
  const columns = ['값'];
  const rows = [[1], [null], [2]];
  const operations = [{ kind: 'missing', column: '값', method: 'replace', value: '0' }];
  const before = replayPreprocessing(columns, rows, operations);
  const reset = resetPreprocessingOperations(columns, rows, operations);
  assert.equal(reset.result.history[0].detail, before.history[0].detail);
  assert.equal(reset.result.history[0].affected, before.history[0].affected);
  assert.deepEqual(reset.operations[0], operations[0]);
});
