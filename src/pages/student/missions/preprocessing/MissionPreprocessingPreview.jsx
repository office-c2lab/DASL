import MissionPreprocessingHistory from './MissionPreprocessingHistory';
import MissionSourceData from '../shared/MissionSourceData';
import { useState } from 'react';
import { ArrowRight, CircleHelp } from 'lucide-react';
import MissionPreprocessingGuideDialog from './MissionPreprocessingGuideDialog';
import { profilingText } from '../../../../services/profiling/profilingTypes';
import { countMissingValues, roleOptions, typeOptions } from './missionPreprocessing';

export default function MissionPreprocessingPreview({
  columns,
  originalRows,
  result,
  tab,
  onTabChange,
  sourceChanged,
  historyDisabled,
  onToggleOperation,
}) {
  const hasResult = result.history.length > 0;
  const activeTab = tab === 'result' && !hasResult ? 'source' : tab;
  const [showChanges, setShowChanges] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const rows = result.rows;
  const marked = new Set(result.markedCells);
  const markedRows = new Set(result.markedCells.map(cell => Number(cell.split(':')[0])));
  const lastOperation = result.history.findLast(item => !item.reverted && !item.skippedByReset);
  const checkLabel = lastOperation?.kind === 'duplicate' ? '중복' : '이상값';
  const visibleRows = rows
    .map((row, index) => ({ row, rowId: result.rowIds[index] }))
    .filter(({ rowId }) => !onlyFlagged || !markedRows.size || markedRows.has(rowId));
  const missingBefore = countMissingValues(columns, originalRows);
  const missingAfter = countMissingValues(columns, result.rows);
  return (
    <section
      aria-label="전처리 데이터 확인"
      className="flex min-h-[32rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:min-h-0"
    >
      <div
        aria-label="데이터 보기"
        className="flex shrink-0 flex-wrap gap-x-5 gap-y-2 border-b border-border"
      >
        {[
          ['source', '원본 데이터'],
          ['result', '전처리 결과'],
          ['history', `작업 이력 ${result.history.length}`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={activeTab === value}
            onClick={() => {
              if (value !== 'result' || hasResult) onTabChange(value);
            }}
            disabled={value === 'result' && !hasResult}
            title={
              value === 'result' && !hasResult
                ? '전처리 작업을 적용하면 결과를 확인할 수 있습니다.'
                : undefined
            }
            className={`disabled:cursor-not-allowed disabled:text-disabled cursor-pointer border-b-2 pb-3 text-xs font-medium sm:text-sm ${activeTab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-haspopup="dialog"
          className="ml-auto inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border-b-2 border-surface pb-3 text-sm font-medium text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          전처리 방법 안내 <CircleHelp size={16} aria-hidden="true" />
        </button>
      </div>
      {sourceChanged && (
        <p
          role="status"
          className="mt-4 max-h-24 shrink-0 overflow-y-auto rounded-lg bg-soft-blue p-3 text-xs leading-5 text-primary"
        >
          원본 또는 검토 결과가 변경되어 현재 데이터를 기준으로 전처리를 다시 진행합니다.
        </p>
      )}
      {activeTab === 'source' ? (
        <div className="mt-4 flex min-h-0 flex-1 flex-col">
          <MissionSourceData datasetName="실습" source={{ columns, rows: originalRows }} />
        </div>
      ) : (
        <>
          {activeTab === 'history' ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div
                tabIndex={0}
                aria-label="전처리 작업 이력 스크롤 영역"
                className="min-h-0 flex-1 overflow-auto overscroll-contain"
              >
                <MissionPreprocessingHistory
                  history={result.history}
                  disabled={historyDisabled}
                  onToggle={onToggleOperation}
                />
              </div>
            </div>
          ) : (
            <>
              <div
                tabIndex={0}
                aria-label="전처리 데이터 표"
                className="mt-4 min-h-0 flex-1 overflow-auto overscroll-contain"
              >
                <table className="w-max min-w-full text-left text-xs">
                  <caption className="sr-only">전처리 결과 미리보기</caption>
                  <thead className="sticky top-0 z-10 bg-background text-muted">
                    <tr>
                      {columns.map(column => (
                        <th
                          key={column}
                          scope="col"
                          className="border-b border-border px-3 py-3 font-medium whitespace-nowrap"
                        >
                          <span>{column}</span>
                          {activeTab === 'result' &&
                            (result.roles[column] || result.types[column]) && (
                              <span className="mt-1 block text-[10px] text-primary">
                                {[
                                  roleOptions.find(item => item.value === result.roles[column])
                                    ?.label,
                                  typeOptions.find(item => item.value === result.types[column])
                                    ?.label,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {visibleRows.map(({ row, rowId }) => {
                      return (
                        <tr
                          key={rowId}
                          className={markedRows.has(rowId) ? 'bg-soft-blue' : undefined}
                        >
                          {columns.map((column, index) => {
                            const changed =
                              activeTab === 'result' &&
                              !Object.is(row[index] ?? null, originalRows[rowId]?.[index] ?? null);
                            const flagged =
                              activeTab === 'result' && marked.has(`${rowId}:${index}`);
                            return (
                              <td key={column} className="px-3 py-3 whitespace-nowrap text-text">
                                <span
                                  title={
                                    flagged
                                      ? `${checkLabel} 확인 대상 값`
                                      : changed
                                        ? `원본: ${profilingText(originalRows[rowId]?.[index]) || '빈 값'}`
                                        : undefined
                                  }
                                  className={`${showChanges && changed ? 'rounded bg-soft-blue px-1 text-primary' : ''} ${flagged ? 'font-medium text-primary' : ''}`}
                                >
                                  {profilingText(row[index]) || (
                                    <span className="text-disabled">빈 값</span>
                                  )}
                                  {flagged && (
                                    <span className="sr-only"> ({checkLabel} 확인 대상)</span>
                                  )}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!rows.length && (
                  <p role="status" className="py-12 text-center text-sm text-muted">
                    조건에 맞는 데이터가 없습니다. 작업을 취소하거나 원본으로 초기화해 주세요.
                  </p>
                )}
              </div>
            </>
          )}
        </>
      )}
      {activeTab !== 'history' && (
        <div
          aria-label="전처리 결과 표시 및 비교"
          className="mt-4 flex shrink-0 flex-wrap items-center gap-3 border-t border-border pt-4"
        >
          {activeTab === 'source' && (
            <p role="status" className="mr-auto text-xs text-muted tabular-nums">
              전체 {originalRows.length.toLocaleString('ko-KR')}행 ·{' '}
              {columns.length.toLocaleString('ko-KR')}열
            </p>
          )}
          {activeTab === 'result' && (
            <div className="mr-auto flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted">
              <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showChanges}
                  onChange={event => setShowChanges(event.target.checked)}
                  className="accent-primary"
                />
                변경된 값 표시
              </label>
              <dl
                aria-label="전처리 전후 비교"
                aria-live="polite"
                className="flex flex-wrap items-center gap-x-3 gap-y-2 border-l border-border pl-3 tabular-nums"
              >
                {[
                  ['행', originalRows.length, result.rows.length],
                  ['열', columns.length, columns.length],
                  ['결측값', missingBefore, missingAfter],
                ].map(([label, before, after]) => (
                  <div key={label} className="inline-flex items-center gap-1 whitespace-nowrap">
                    <dt>{label}</dt>
                    <dd className="inline-flex items-center gap-1">
                      <span>{before.toLocaleString('ko-KR')}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                      <span className="sr-only">에서</span>
                      <span className={before !== after ? 'font-medium text-primary' : undefined}>
                        {after.toLocaleString('ko-KR')}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              {markedRows.size > 0 && (
                <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={onlyFlagged}
                    onChange={event => setOnlyFlagged(event.target.checked)}
                    className="accent-primary"
                  />
                  확인 대상만 보기
                </label>
              )}
            </div>
          )}
        </div>
      )}
      {guideOpen && <MissionPreprocessingGuideDialog onClose={() => setGuideOpen(false)} />}
    </section>
  );
}
