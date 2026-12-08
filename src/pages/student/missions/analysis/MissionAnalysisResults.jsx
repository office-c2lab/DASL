import { noCodeAnalysisLabel } from './missionNoCodeAnalysis';
import MissionSourceData from '../shared/MissionSourceData';
import MissionAnalysisStatistics from './MissionAnalysisStatistics';
import { MAX_SQL_RESULT_ROWS } from './missionSqlAnalysis';

export default function MissionAnalysisResults({ run }) {
  if (
    !run ||
    (run.method !== 'sql' &&
      (!run.analysisType || run.analysisType === 'basic') &&
      Array.isArray(run.result))
  )
    return <MissionAnalysisStatistics run={run} />;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 pt-4">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h2 className="min-w-0 text-sm font-semibold text-text">
          {run.targetName} ·{' '}
          {run.method === 'sql' ? 'SQL 분석' : noCodeAnalysisLabel(run.analysisType)}
        </h2>
        <p className="shrink-0 text-xs text-muted">
          {run.result.rows.length.toLocaleString()}행 · {run.result.columns.length}열
        </p>
      </div>
      {run.result.truncated && (
        <p role="status" className="shrink-0 text-xs text-primary">
          최대 {MAX_SQL_RESULT_ROWS.toLocaleString()}행까지 표시합니다.{' '}
          {run.method === 'sql' ? 'LIMIT과 조건을 조정해 주세요.' : '분석 범위를 조정해 주세요.'}
        </p>
      )}
      {run.method === 'sql' && (
        <details className="shrink-0 text-xs text-muted">
          <summary className="cursor-pointer">실행한 SQL</summary>
          <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-background p-3 font-mono text-xs whitespace-pre-wrap">
            {run.sql}
          </pre>
        </details>
      )}
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-border">
        <MissionSourceData
          datasetName={run.targetName}
          dataLabel={run.method === 'sql' ? 'SQL 분석 결과' : '분석 결과'}
          source={run.result}
        />
      </div>
      {!run.result.rows.length && (
        <p role="status" className="shrink-0 text-xs text-muted">
          {run.analysisType === 'outlier'
            ? '탐지된 이상값이 없습니다.'
            : '조건에 맞는 데이터가 없습니다.'}
        </p>
      )}
    </div>
  );
}
