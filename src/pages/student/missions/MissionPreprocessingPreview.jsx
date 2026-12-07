import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { profilingText } from '../../../services/profiling/profilingTypes';
import { countMissingValues, roleOptions, typeOptions } from './missionPreprocessing';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';

export default function MissionPreprocessingPreview({
  columns,
  originalRows,
  result,
  tab,
  onTabChange,
  completed,
  disabled,
  onComplete,
  onReset,
  onUndo,
  onEdit,
  hasOperations,
}) {
  const [showChanges, setShowChanges] = useState(true);
  const rows = tab === 'source' ? originalRows : result.rows;
  const marked = new Set(result.markedCells);
  const missingBefore = countMissingValues(columns, originalRows);
  const missingAfter = countMissingValues(columns, result.rows);
  return (
    <section
      aria-label="전처리 데이터 확인"
      className="flex min-h-[32rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:min-h-0"
    >
      <div aria-label="데이터 보기" className="flex shrink-0 gap-5 border-b border-border">
        {[
          ['source', '원본 데이터'],
          ['result', '전처리 결과'],
          ['history', `작업 이력 ${result.history.length}`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => onTabChange(value)}
            className={`cursor-pointer border-b-2 pb-3 text-xs font-medium sm:text-sm ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <dl aria-label="전처리 전후 비교" className="my-4 grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
        {[
          ['데이터 행', originalRows.length, result.rows.length],
          ['데이터 열', columns.length, columns.length],
          ['결측값', missingBefore, missingAfter],
        ].map(([label, before, after]) => (
          <div key={label} className="min-w-0 rounded-lg bg-background p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-2 text-sm font-semibold text-text tabular-nums">
              {before.toLocaleString()} → {after.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
      {tab === 'history' ? (
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {!result.history.length ? (
            <p className="py-14 text-center text-sm text-muted">적용한 전처리 작업이 없습니다.</p>
          ) : (
            <ol className="divide-y divide-border">
              {result.history.map((item, index) => (
                <li key={index} className="py-4">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold text-text">
                      {index + 1}. {item.label}
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {item.rowCount.toLocaleString()}행
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-muted">
                    {item.column === '__all__' ? '전체 컬럼' : item.column} · {item.detail}
                  </p>
                  <p className="mt-1 text-xs text-primary">
                    {item.kind === 'role'
                      ? `${item.affected}개 컬럼 설정`
                      : `${item.affected.toLocaleString()}개 값 또는 행 처리·확인`}
                  </p>
                </li>
              ))}
            </ol>
          )}
          <button
            type="button"
            onClick={onUndo}
            disabled={disabled || completed || !hasOperations}
            className={`${secondaryButtonClass} mt-4 disabled:cursor-not-allowed disabled:opacity-50`}
          >
            마지막 작업 취소
          </button>
        </div>
      ) : (
        <>
          <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-3 text-xs text-muted">
            <p>
              {tab === 'source' ? '원본 데이터' : '전처리된 데이터'} ·{' '}
              {rows.length.toLocaleString()}행
            </p>
            {tab === 'result' && (
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={showChanges}
                  onChange={event => setShowChanges(event.target.checked)}
                  className="accent-primary"
                />
                변경된 값 표시
              </label>
            )}
          </div>
          <div
            tabIndex={0}
            aria-label="전처리 데이터 표"
            className="min-h-0 flex-1 overflow-auto overscroll-contain"
          >
            <table className="w-max min-w-full text-left text-xs">
              <caption className="sr-only">
                {tab === 'source' ? '원본 데이터' : '전처리 결과'} 미리보기
              </caption>
              <thead className="sticky top-0 z-10 bg-surface text-muted">
                <tr>
                  {columns.map(column => (
                    <th
                      key={column}
                      scope="col"
                      className="border-b border-border px-3 py-3 font-medium whitespace-nowrap"
                    >
                      <span>{column}</span>
                      {tab === 'result' && (result.roles[column] || result.types[column]) && (
                        <span className="mt-1 block text-[10px] text-primary">
                          {[
                            roleOptions.find(item => item.value === result.roles[column])?.label,
                            typeOptions.find(item => item.value === result.types[column])?.label,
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
                {rows.map((row, rowIndex) => {
                  const rowId = tab === 'source' ? rowIndex : result.rowIds[rowIndex];
                  return (
                    <tr key={rowId}>
                      {columns.map((column, index) => {
                        const changed =
                          tab === 'result' &&
                          !Object.is(row[index] ?? null, originalRows[rowId]?.[index] ?? null);
                        const flagged = tab === 'result' && marked.has(`${rowId}:${index}`);
                        return (
                          <td key={column} className="px-3 py-3 whitespace-nowrap text-text">
                            <span
                              title={
                                flagged
                                  ? '확인 대상 값'
                                  : changed
                                    ? `원본: ${profilingText(originalRows[rowId]?.[index]) || '빈 값'}`
                                    : undefined
                              }
                              className={`${showChanges && changed ? 'rounded bg-soft-blue px-1 text-primary' : ''} ${flagged ? 'underline decoration-primary decoration-dotted underline-offset-4' : ''}`}
                            >
                              {profilingText(row[index]) || (
                                <span className="text-disabled">빈 값</span>
                              )}
                              {flagged && <span className="sr-only"> (확인 대상)</span>}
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
      <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onReset}
          disabled={disabled || completed || !hasOperations}
          className="cursor-pointer text-xs text-muted hover:text-primary disabled:cursor-not-allowed disabled:text-disabled"
        >
          원본으로 초기화
        </button>
        {completed ? (
          <div className="flex items-center gap-3">
            <p role="status" className="inline-flex items-center gap-1 text-xs text-primary">
              <CheckCircle2 size={15} aria-hidden="true" />
              전처리 완료
            </p>
            <button
              type="button"
              onClick={onEdit}
              disabled={disabled}
              className={`${secondaryButtonClass} disabled:opacity-50`}
            >
              전처리 수정
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            disabled={disabled || !result.rows.length}
            className="min-h-9 cursor-pointer rounded-lg bg-primary px-4 text-xs font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
          >
            전처리 완료
          </button>
        )}
      </div>
    </section>
  );
}
