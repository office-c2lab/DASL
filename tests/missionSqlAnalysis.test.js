import test from 'node:test';
import assert from 'node:assert/strict';
import initSqlJs from 'sql.js';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  DEFAULT_ANALYSIS_SQL,
  getSqlAnalysisSource,
  getSqlAnalysisExamples,
  executeAnalysisSql,
  MAX_SQL_RESULT_ROWS,
} from '../src/pages/student/missions/analysis/missionSqlAnalysis.js';
const SQL = await initSqlJs();
const target = {
  kind: 'preprocessed',
  source: createPreprocessingTable(
    ['지역', '인구', '기준연도'],
    [
      ['A', 10, 2025],
      ['A', 20, 2025],
      ['B', 30, 2025],
    ]
  ),
};
const query = sql => executeAnalysisSql(SQL, getSqlAnalysisSource(target), sql);

test('SQL executes actual selected data, predicates, grouped aggregates and read-only CTEs', () => {
  assert.deepEqual(query(DEFAULT_ANALYSIS_SQL).rows, target.source.rows);
  assert.deepEqual(
    query(
      'SELECT "지역", SUM("인구") AS "인구 합계" FROM analysis_data GROUP BY "지역" ORDER BY "지역"'
    ).rows,
    [
      ['A', 30],
      ['B', 30],
    ]
  );
  assert.deepEqual(
    query(
      'WITH selected AS (SELECT * FROM analysis_data WHERE "인구" >= 20) SELECT AVG("인구") AS "평균" FROM selected'
    ).rows,
    [[25]]
  );
  assert.equal(query('SELECT * FROM analysis_data WHERE "인구">1000').rows.length, 0);
  assert.deepEqual(target.source.rows, [
    ['A', 10, 2025],
    ['A', 20, 2025],
    ['B', 30, 2025],
  ]);
});

test('write commands, mixed statements and write CTEs are blocked without changing the input', () => {
  for (const sql of [
    'DELETE FROM analysis_data',
    'DROP TABLE analysis_data',
    'PRAGMA query_only = OFF',
    "ATTACH DATABASE 'x' AS x",
    'SELECT * FROM analysis_data; DELETE FROM analysis_data',
    'WITH x AS (SELECT 1) DELETE FROM analysis_data',
  ])
    assert.throws(() => query(sql));
  assert.equal(query('SELECT COUNT(*) FROM analysis_data').rows[0][0], 3);
  assert.throws(() => query('SELECT 1; SELECT 2'), /한 문장/);
  assert.deepEqual(query("-- comment\n/* another comment */SELECT ';literal' AS value;").rows, [
    [';literal'],
  ]);
  assert.throws(() => query('SELECT FROM analysis_data'));
  assert.throws(() => query(''), /입력/);
  assert.throws(() => query('SELECT ' + '1'.repeat(20001)), /20,000/);
});

test('typed values and disclosure controls remain accurate and restricted columns cannot be queried', () => {
  const source = {
    ...createPreprocessingTable(
      ['지역', '값', '제외값'],
      [
        ['A', '1,200', 99],
        ['B', '표시 제한', 88],
        ['C', '', 77],
      ]
    ),
    types: { 값: 'integer' },
    roles: { 제외값: 'exclude' },
  };
  const descriptor = getSqlAnalysisSource({ kind: 'linked', source });
  assert.deepEqual(descriptor.columns, ['지역', '값']);
  assert.equal(descriptor.suppressed, 1);
  const result = executeAnalysisSql(
    SQL,
    descriptor,
    'SELECT SUM("값"), AVG("값"), COUNT("값") FROM analysis_data'
  );
  assert.deepEqual(result.rows, [[1200, 1200, 1]]);
  assert.throws(() => executeAnalysisSql(SQL, descriptor, 'SELECT 제외값 FROM analysis_data'));
  assert.throws(
    () =>
      getSqlAnalysisSource({ kind: 'preprocessed', source: { ...source, dataUnit: 'individual' } }),
    /집계한 연계/
  );
});

test('column names are quoted safely, duplicate output labels are distinct, and large results are capped', () => {
  const odd = '수량"; DROP TABLE analysis_data; --';
  const descriptor = getSqlAnalysisSource({
    kind: 'linked',
    source: createPreprocessingTable([odd], [[10]]),
  });
  assert.deepEqual(executeAnalysisSql(SQL, descriptor, DEFAULT_ANALYSIS_SQL).rows, [[10]]);
  assert.deepEqual(query('SELECT "인구", "인구" FROM analysis_data LIMIT 1').columns, [
    '인구',
    '인구 (2)',
  ]);
  const large = getSqlAnalysisSource({
    kind: 'linked',
    source: createPreprocessingTable(
      ['값'],
      Array.from({ length: MAX_SQL_RESULT_ROWS + 2 }, (_, i) => [i])
    ),
  });
  const result = executeAnalysisSql(SQL, large, 'SELECT * FROM analysis_data');
  assert.equal(result.rows.length, MAX_SQL_RESULT_ROWS);
  assert.equal(result.truncated, true);
});

test('SQL examples are valid for the current schema, including Korean or quoted column names', () => {
  const examples = getSqlAnalysisExamples(target);
  assert.deepEqual(
    examples.map(item => item.label),
    ['기본 조회', '그룹 집계', '조건 조회']
  );
  for (const example of examples) assert.doesNotThrow(() => query(example.sql));
  assert.match(examples[2].sql, /인구/);
});

test('background or failed analysis runs append history without replacing the active result', async () => {
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  const { useStudentAnalysisStore } = await import('../src/stores/useStudentAnalysisStore.js');
  const state = () => useStudentAnalysisStore.getState();
  const key = 'sql-store';
  state().updateWorkspace(key, {
    selection: { id: 'target', fingerprint: 'v1' },
    sql: DEFAULT_ANALYSIS_SQL,
    analysisMethod: 'sql',
  });
  state().saveRun(key, { id: 'success', method: 'sql', result: query(DEFAULT_ANALYSIS_SQL) });
  state().saveRun(
    key,
    { id: 'background', method: 'sql', result: query('SELECT 1') },
    { activate: false }
  );
  state().saveRun(
    key,
    { id: 'failure', method: 'sql', result: null, status: 'error', error: 'syntax error' },
    { activate: false }
  );
  assert.equal(state().workspaces[key].activeRunId, 'success');
  assert.equal(state().runs[key].length, 3);
  await useStudentAnalysisStore.persist.rehydrate();
  assert.equal(state().workspaces[key].sql, DEFAULT_ANALYSIS_SQL);
  assert.equal(state().runs[key][0].result.rows.length, 3);
});
