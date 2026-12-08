import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { executeAnalysisSql } from './missionSqlAnalysis';

self.onmessage = async event => {
  try {
    const SQL = await initSqlJs({ locateFile: () => wasmUrl });
    self.postMessage({ result: executeAnalysisSql(SQL, event.data.source, event.data.sql) });
  } catch (error) {
    self.postMessage({ error: error.message || 'SQL을 실행하지 못했습니다.' });
  }
};
