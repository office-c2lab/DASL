import { useState } from 'react';
import { noCodeAnalysisLabel } from './missionNoCodeAnalysis';
import MissionSourceData from '../shared/MissionSourceData';
import MissionAnalysisStatistics from './MissionAnalysisStatistics';
import MissionAnalysisChart from './MissionAnalysisChart';
import { getAnalysisResultTable } from './missionAnalysisResultData';
import { MAX_SQL_RESULT_ROWS } from './missionSqlAnalysis';

function AnalysisResultViews({ run }) {
  const [tab, setTab] = useState('data');
  const table = getAnalysisResultTable(run);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-hidden pt-4">
      <h2 className="shrink-0 text-sm font-semibold text-text">
        {run.targetName} ·{' '}
        {run.method === 'sql' ? 'SQL 분석' : noCodeAnalysisLabel(run.analysisType)}
      </h2>
      <div
        aria-label="분석 결과 보기"
        className="flex min-w-0 shrink-0 items-center justify-between gap-3 border-b border-border pb-3"
      >
        <div className="flex min-w-0 gap-2 overflow-x-auto whitespace-nowrap">
          {[
            ['data', '데이터'],
            ['chart', '차트'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`min-h-8 shrink-0 cursor-pointer rounded-lg px-3 text-xs ${tab === value ? 'bg-soft-blue font-medium text-primary' : 'text-muted hover:bg-background'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="shrink-0 text-xs text-muted">
          {table.rows.length.toLocaleString()}행 · {table.columns.length}열
        </p>
      </div>
      {table.truncated && (
        <p role="status" className="shrink-0 text-xs text-primary">
          최대 {MAX_SQL_RESULT_ROWS.toLocaleString()}행까지 표시합니다.{' '}
          {run.method === 'sql' ? 'LIMIT과 조건을 조정해 주세요.' : '분석 범위를 조정해 주세요.'}
        </p>
      )}
      {tab === 'data' ? (
        <>
          {run.method === 'sql' && (
            <details className="shrink-0 text-xs text-muted">
              <summary className="cursor-pointer">실행한 SQL</summary>
              <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-background p-3 font-mono text-xs whitespace-pre-wrap">
                {run.sql}
              </pre>
            </details>
          )}
          {Array.isArray(run.result) ? (
            <MissionAnalysisStatistics run={run} showTitle={false} />
          ) : (
            <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-border">
              <MissionSourceData
                datasetName={run.targetName}
                dataLabel={run.method === 'sql' ? 'SQL 분석 결과' : '분석 결과'}
                source={table}
              />
            </div>
          )}
          {!table.rows.length && (
            <p role="status" className="shrink-0 text-xs text-muted">
              {run.analysisType === 'outlier'
                ? '탐지된 이상값이 없습니다.'
                : '조건에 맞는 데이터가 없습니다.'}
            </p>
          )}
        </>
      ) : (
        <div
          tabIndex={0}
          aria-label="분석 차트 스크롤 영역"
          className="min-h-0 flex-1 overflow-auto overscroll-contain py-1"
        >
          <MissionAnalysisChart run={run} />
        </div>
      )}
    </div>
  );
}
export default function MissionAnalysisResults({ run }) {
  return run?.result ? (
    <AnalysisResultViews key={run.id} run={run} />
  ) : (
    <MissionAnalysisStatistics run={null} />
  );
}
