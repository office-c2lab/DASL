import MissionSqlEditor from './MissionSqlEditor';
import MissionAnalysisFilters from './MissionAnalysisFilters';
import MissionNoCodeSettings from './MissionNoCodeSettings';
import { Code2, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { DEFAULT_ANALYSIS_SQL, getSqlAnalysisSource } from './missionSqlAnalysis';

export default function MissionAnalysisSettings({
  target,
  method,
  sql,
  columns,
  allowedColumns,
  analysisType,
  dimension,
  onType,
  onDimension,
  onMethod,
  onSql,
  onColumns,
  disabled,
  groupBy,
  aggregations,
  filters,
  onGroupBy,
  onAggregations,
  onFilters,
  outlierSettings,
  onOutlierSettings,
}) {
  let source;
  let sourceError = '';
  try {
    source = getSqlAnalysisSource(target);
  } catch (error) {
    sourceError = error.message;
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(sql);
      toast.info('SQL을 복사했습니다.');
    } catch {
      toast.info('SQL을 선택해 복사해 주세요.');
    }
  }
  return (
    <div
      aria-label="분석 설정 스크롤 영역"
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-3 py-5 sm:px-4"
    >
      <div role="group" aria-label="분석 방식" className="flex shrink-0 items-center gap-2">
        {[
          { id: 'basic', label: '노코드 분석', Icon: SlidersHorizontal },
          { id: 'sql', label: 'SQL 분석', Icon: Code2 },
        ].map(option => (
          <button
            key={option.id}
            type="button"
            aria-pressed={method === option.id}
            disabled={disabled}
            onClick={() => onMethod(option.id)}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm ${method === option.id ? 'bg-soft-blue font-medium text-primary' : 'text-muted hover:bg-background'} disabled:cursor-not-allowed disabled:text-disabled`}
          >
            <option.Icon size={14} aria-hidden="true" />
            {option.label}
          </button>
        ))}
      </div>
      {method === 'sql' ? (
        <>
          <div className="grid min-h-72 flex-1 grid-cols-1 gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <aside
              aria-label="SQL 데이터 구조"
              className="flex max-h-36 min-h-0 flex-col rounded-lg border border-border p-3 sm:max-h-none"
            >
              <h3 className="shrink-0 border-b border-border pb-3 text-sm font-medium text-text">
                데이터 구조
              </h3>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pt-3">
                <p className="text-sm text-primary">analysis_data</p>
                {source?.columns.map((column, index) => (
                  <div key={column} className="flex items-start justify-between gap-3">
                    <p className="text-sm wrap-anywhere text-text">{column}</p>
                    <p className="shrink-0 text-xs leading-5 text-disabled">
                      {source.types[index]}
                    </p>
                  </div>
                ))}
                {sourceError && <p className="text-xs leading-5 text-muted">{sourceError}</p>}
              </div>
            </aside>
            <MissionSqlEditor
              sql={sql}
              onChange={onSql}
              disabled={disabled}
              onCopy={copy}
              onReset={() => onSql(DEFAULT_ANALYSIS_SQL)}
            />
          </div>
          {source?.suppressed > 0 && (
            <p className="shrink-0 text-xs leading-5 text-muted">
              표시 제한 값은 SQL에서 NULL로 취급하며 집계 계산에서 제외합니다.
            </p>
          )}
        </>
      ) : (
        <div className="mission-no-code-settings mx-auto w-full max-w-4xl space-y-6">
          <MissionNoCodeSettings
            outlierSettings={outlierSettings}
            onOutlierSettings={onOutlierSettings}
            groupBy={groupBy}
            aggregations={aggregations}
            onGroupBy={onGroupBy}
            onAggregations={onAggregations}
            target={target}
            type={analysisType}
            columns={columns}
            dimension={dimension}
            allowedColumns={allowedColumns}
            onType={onType}
            onColumns={onColumns}
            onDimension={onDimension}
            disabled={disabled}
          />
          <MissionAnalysisFilters
            target={target}
            filters={filters}
            onChange={onFilters}
            disabled={disabled}
          />
        </div>
      )}
    </div>
  );
}
