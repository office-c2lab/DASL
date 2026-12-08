import MissionNoCodeSettings from './MissionNoCodeSettings';
import { Code2, Copy, SlidersHorizontal, Table2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  DEFAULT_ANALYSIS_SQL,
  getSqlAnalysisSource,
  getSqlAnalysisExamples,
} from './missionSqlAnalysis';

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
}) {
  let source;
  let sourceError = '';
  try {
    source = getSqlAnalysisSource(target);
  } catch (error) {
    sourceError = error.message;
  }
  const examples = getSqlAnalysisExamples(target);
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
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain py-5"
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
          <div className="grid min-h-72 flex-1 grid-cols-1 gap-3 sm:min-h-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <aside
              aria-label="SQL 데이터 구조"
              className="flex max-h-36 min-h-0 flex-col rounded-lg border border-border p-3 sm:max-h-none"
            >
              <h3 className="shrink-0 border-b border-border pb-3 text-sm font-medium text-text">
                데이터 구조
              </h3>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pt-3">
                <p className="flex items-center gap-2 text-xs text-primary">
                  <Table2 size={13} aria-hidden="true" />
                  analysis_data
                </p>
                {source?.columns.map((column, index) => (
                  <div key={column} className="space-y-1">
                    <p className="text-sm wrap-anywhere text-text">{column}</p>
                    <p className="text-xs text-muted">{source.types[index]}</p>
                  </div>
                ))}
                {sourceError && <p className="text-xs leading-5 text-muted">{sourceError}</p>}
              </div>
            </aside>
            <div className="flex min-h-56 min-w-0 flex-col overflow-hidden rounded-lg border border-border sm:min-h-0">
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 py-1">
                <span className="text-xs text-muted">analysis.sql</span>
                <button
                  type="button"
                  aria-label="SQL 복사"
                  onClick={copy}
                  className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-soft-blue hover:text-primary"
                >
                  <Copy size={14} aria-hidden="true" />
                </button>
              </div>
              <textarea
                aria-label="SQL 편집기"
                spellCheck={false}
                value={sql}
                maxLength={20000}
                disabled={disabled}
                onChange={event => onSql(event.target.value)}
                className="min-h-40 w-full flex-1 resize-none overflow-auto bg-surface p-3 font-mono text-sm leading-6 text-text outline-none disabled:text-muted sm:min-h-0"
              />
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border px-3 py-2 text-xs text-muted">
                <span>{sql.split('\n').length}줄</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSql(DEFAULT_ANALYSIS_SQL)}
                  className="cursor-pointer text-muted hover:text-primary disabled:cursor-not-allowed disabled:text-disabled"
                >
                  초기화
                </button>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
            <span className="text-muted">SQL 예제</span>
            {examples.map(item => (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                aria-pressed={sql === item.sql}
                onClick={() => onSql(item.sql)}
                className={`min-h-7 cursor-pointer rounded-full border px-3 ${sql === item.sql ? 'border-primary text-primary' : 'border-border text-muted hover:text-primary'} disabled:cursor-not-allowed disabled:text-disabled`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {source?.suppressed > 0 && (
            <p className="shrink-0 text-xs leading-5 text-muted">
              표시 제한 값은 SQL에서 NULL로 취급하며 집계 계산에서 제외합니다.
            </p>
          )}
        </>
      ) : (
        <MissionNoCodeSettings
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
      )}
    </div>
  );
}
