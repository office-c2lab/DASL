import {
  getLinkageColumnRestriction,
  isPersonalLinkageInput,
  SUPPRESSED_LINKAGE_CELL,
} from '../linkage/missionLinkagePrivacy.js';
import { parseProfilingNumber } from '../../../../services/profiling/profilingTypes.js';

export const DEFAULT_ANALYSIS_SQL = 'SELECT *\nFROM analysis_data\nLIMIT 100;';
export const MAX_SQL_RESULT_ROWS = 1000;
export const quoteSqlIdentifier = value => `"${String(value).replaceAll('"', '""')}"`;
export const getSqlColumnType = (source, column) =>
  ({ integer: 'INTEGER', real: 'REAL', boolean: 'INTEGER' })[
    source.types?.[column] ?? source.columnTypes?.[column]
  ] ?? 'TEXT';

export function getSqlAnalysisSource(target) {
  if (!target?.source) throw new Error('분석 대상 데이터셋을 선택해 주세요.');
  const { source } = target;
  if (target.kind === 'preprocessed' && isPersonalLinkageInput(source))
    throw new Error('개인 단위 데이터는 집계한 연계 데이터셋을 선택해 SQL 분석을 진행해 주세요.');
  const columns = source.columns.filter(column => !getLinkageColumnRestriction(source, column));
  if (!columns.length)
    throw new Error(
      '분석에 사용할 수 있는 컬럼이 없습니다. 컬럼 역할과 보안 분류를 확인해 주세요.'
    );
  const types = columns.map(column => getSqlColumnType(source, column));
  const indices = columns.map(column => source.columns.indexOf(column));
  let suppressed = 0;
  const rows = source.rows.map(row =>
    indices.map((index, columnIndex) => {
      const value = row[index];
      if (value === SUPPRESSED_LINKAGE_CELL) {
        suppressed++;
        return null;
      }
      if (value === null || value === undefined || String(value).trim() === '') return null;
      if (types[columnIndex] !== 'TEXT')
        return typeof value === 'boolean' ? Number(value) : parseProfilingNumber(value);
      return value instanceof Date ? value.toISOString() : String(value);
    })
  );
  return { columns, types, rows, suppressed };
}

export function getSqlAnalysisExamples(target) {
  const columns = target?.source?.columns ?? [];
  const allowed = columns.filter(column => !getLinkageColumnRestriction(target.source, column));
  const dimension =
    allowed.find(column => getSqlColumnType(target.source, column) === 'TEXT') ?? allowed[0];
  const numeric = allowed.find(
    column =>
      ['INTEGER', 'REAL'].includes(getSqlColumnType(target.source, column)) &&
      !/연도|년도|year/i.test(column)
  );
  return [
    { id: 'basic', label: '기본 조회', sql: DEFAULT_ANALYSIS_SQL },
    {
      id: 'group',
      label: '그룹 집계',
      sql: dimension
        ? `SELECT ${quoteSqlIdentifier(dimension)}, COUNT(*) AS "행 수"\nFROM analysis_data\nGROUP BY ${quoteSqlIdentifier(dimension)}\nORDER BY "행 수" DESC\nLIMIT 100;`
        : 'SELECT COUNT(*) AS "행 수"\nFROM analysis_data;',
    },
    {
      id: 'filter',
      label: '조건 조회',
      sql: allowed.length
        ? `SELECT *\nFROM analysis_data\nWHERE ${quoteSqlIdentifier(numeric ?? dimension)} ${numeric ? '> 0' : 'IS NOT NULL'}\nLIMIT 100;`
        : DEFAULT_ANALYSIS_SQL,
    },
  ];
}

export function validateAnalysisSql(sql) {
  if (!sql.trim()) throw new Error('실행할 SQL을 입력해 주세요.');
  if (sql.length > 20000) throw new Error('SQL은 20,000자 이내로 입력해 주세요.');
  const start = sql.replace(/^(?:\s+|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/, '');
  if (!/^(SELECT|WITH)\b/i.test(start))
    throw new Error(
      '조회 및 집계 전용입니다. SELECT 또는 WITH로 시작하는 SQL만 실행할 수 있습니다.'
    );
}

export function executeAnalysisSql(SQL, source, sql) {
  validateAnalysisSql(sql);
  const db = new SQL.Database();
  try {
    db.run(
      `CREATE TABLE analysis_data (${source.columns.map((column, index) => `${quoteSqlIdentifier(column)} ${source.types[index]}`).join(',')})`
    );
    const insert = db.prepare(
      `INSERT INTO analysis_data VALUES (${source.columns.map(() => '?').join(',')})`
    );
    try {
      db.run('BEGIN');
      for (const row of source.rows) insert.run(row);
      db.run('COMMIT');
    } finally {
      insert.free();
    }
    db.run('PRAGMA query_only = ON');
    let count = 0;
    for (const statement of db.iterateStatements(sql)) {
      count++;
      if (count > 1) throw new Error('SQL은 한 번에 한 문장만 실행해 주세요.');
      // Iteration frees each prepared statement without executing it.
      void statement;
    }
    if (count !== 1) throw new Error('실행할 SQL을 입력해 주세요.');
    const statement = db.prepare(sql);
    try {
      const used = new Set();
      const columns = statement.getColumnNames().map(name => {
        let result = name;
        let suffix = 2;
        while (used.has(result)) result = `${name} (${suffix++})`;
        used.add(result);
        return result;
      });
      const rows = [];
      while (statement.step()) {
        if (rows.length === MAX_SQL_RESULT_ROWS)
          return { columns, rows, truncated: true, suppressedInput: source.suppressed };
        rows.push(
          statement.get().map(value => (value instanceof Uint8Array ? '바이너리 값' : value))
        );
      }
      return { columns, rows, truncated: false, suppressedInput: source.suppressed };
    } finally {
      statement.free();
    }
  } catch (error) {
    if (/readonly/i.test(error.message))
      throw new Error('조회 및 집계 전용입니다. 데이터를 변경하는 SQL은 실행할 수 없습니다.', {
        cause: error,
      });
    throw error;
  } finally {
    db.close();
  }
}
