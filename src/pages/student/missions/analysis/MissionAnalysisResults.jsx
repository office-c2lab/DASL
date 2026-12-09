import MissionRegionalGapSummary from './MissionRegionalGapSummary';
import { useState } from 'react';
import { getAnalysisResultName } from './missionAnalysisResultsList';
import MissionSourceData from '../shared/MissionSourceData';
import MissionAnalysisStatistics from './MissionAnalysisStatistics';
import MissionAnalysisChart from './MissionAnalysisChart';
import { MAX_SQL_RESULT_ROWS } from './missionSqlAnalysis';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  getAnalysisChartSettings,
  getAnalysisChartTypeOptions,
  formatAnalysisValue,
  getAnalysisResultTable,
} from './missionAnalysisResultData';

function AnalysisResultViews({ run, historical, confirmed, onChartSettingsChange }) {
  const [tab, setTab] = useState('data');
  const [localSettings, setLocalSettings] = useState(() => getAnalysisChartSettings(run));
  const settings = onChartSettingsChange ? getAnalysisChartSettings(run) : localSettings;
  function changeSettings(patch) {
    if (onChartSettingsChange) onChartSettingsChange(patch);
    else setLocalSettings(current => getAnalysisChartSettings(run, { ...current, ...patch }));
  }
  const table = getAnalysisResultTable(run);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-hidden pt-4">
      {historical && (
        <p role="status" className="shrink-0 text-xs text-primary">
          과거 실행 결과를 조회하고 있습니다. 현재 분석 조건과 확정 상태는 변경되지 않습니다.
        </p>
      )}
      {confirmed && <p className="shrink-0 text-xs font-medium text-primary">현재 확정 결과</p>}
      <h2 className="shrink-0 text-sm font-semibold text-text">{getAnalysisResultName(run)}</h2>
      <div
        aria-label="분석 결과 보기"
        className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border pb-3"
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
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <p className="text-xs text-muted">
            {table.rows.length.toLocaleString()}행 · {table.columns.length}열
          </p>
          {tab === 'chart' && (
            <CustomDropdown
              ariaLabel="그래프 유형"
              value={settings.chartType}
              options={getAnalysisChartTypeOptions(run)}
              onChange={chartType => changeSettings({ chartType })}
              className="w-40 [&>button]:h-8 [&>button]:rounded-full"
            />
          )}
        </div>
      </div>
      {table.truncated && (
        <p role="status" className="shrink-0 text-xs text-primary">
          최대 {MAX_SQL_RESULT_ROWS.toLocaleString()}행까지 표시합니다.{' '}
          {run.method === 'sql' ? 'LIMIT과 조건을 조정해 주세요.' : '분석 범위를 조정해 주세요.'}
        </p>
      )}
      {run.result.regionalGaps && <MissionRegionalGapSummary gaps={run.result.regionalGaps} />}
      {run.analysisType === 'outlier' && run.method !== 'sql' && (
        <p className="shrink-0 text-xs leading-5 text-muted">
          {run.result.rowNumbering
            ? '분석 대상 행은 공통 필터 적용 전 전처리 데이터의 행 번호입니다. 원본 데이터 행은 선택한 데이터셋의 전처리 전 행 번호이며 헤더를 제외합니다. 연계 데이터셋은 생성된 데이터의 행을 기준으로 합니다.'
            : '이전 기록의 행 번호는 실행 당시 필터 적용 후 데이터의 순서입니다.'}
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
                formatValue={formatAnalysisValue}
                rowNumberLabel={
                  run.method !== 'sql' && run.analysisType === 'outlier' ? '결과 순서' : '행'
                }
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
          <MissionAnalysisChart
            run={run}
            chartType={settings.chartType}
            axes={settings}
            onAxesChange={changeSettings}
          />
        </div>
      )}
    </div>
  );
}
export default function MissionAnalysisResults({
  run,
  historical = false,
  confirmed = false,
  onChartSettingsChange,
}) {
  return run?.result ? (
    <AnalysisResultViews
      key={run.id}
      run={run}
      historical={historical}
      confirmed={confirmed}
      onChartSettingsChange={onChartSettingsChange}
    />
  ) : (
    <MissionAnalysisStatistics run={null} />
  );
}
