import { getSqlAnalysisSource, validateAnalysisSql } from './missionSqlAnalysis';

export function runMissionSql(target, sql, { signal, timeout = 10000 } = {}) {
  validateAnalysisSql(sql);
  const source = getSqlAnalysisSource(target);
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./missionSqlWorker.js', import.meta.url), {
      type: 'module',
    });
    const finish = (error, result) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      worker.terminate();
      if (error) reject(error);
      else resolve(result);
    };
    const abort = () => finish(new DOMException('SQL 실행을 취소했습니다.', 'AbortError'));
    const timer = setTimeout(
      () =>
        finish(new Error('SQL 실행 시간이 초과되었습니다. 조건을 줄이거나 LIMIT을 추가해 주세요.')),
      timeout
    );
    worker.onmessage = event =>
      finish(event.data.error ? new Error(event.data.error) : null, event.data.result);
    worker.onerror = () =>
      finish(new Error('SQL 실행 환경을 불러오지 못했습니다. 다시 실행해 주세요.'));
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) {
      abort();
      return;
    }
    worker.postMessage({ source, sql });
  });
}
