import { useState } from 'react';
import { Eye, Trash2, Pencil, Check, X } from 'lucide-react';
import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import { destructiveButtonClass } from '../../../../components/buttons/buttonStyles';
import { noCodeAnalysisLabel } from './missionNoCodeAnalysis';
import {
  filterAnalysisResults,
  getAnalysisConditionSummary,
  getAnalysisResultName,
} from './missionAnalysisResultsList';

function ResultName({ run, index, disabled, onRename }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  if (editing)
    return (
      <form
        onSubmit={event => {
          event.preventDefault();
          if (!name.trim()) {
            setError('결과명을 입력해 주세요.');
            return;
          }
          if (onRename(run, name)) {
            setEditing(false);
            setError('');
          }
        }}
        className="space-y-1"
      >
        <div className="flex items-center gap-1">
          <input
            aria-label={`${index + 1}번 분석 결과명`}
            autoFocus
            disabled={disabled}
            value={name}
            maxLength={100}
            onChange={event => {
              setName(event.target.value);
              setError('');
            }}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.preventDefault();
                setEditing(false);
              }
            }}
            className="min-w-0 flex-1 rounded-md border border-primary px-2 py-1 text-sm text-text focus:outline-2 focus:outline-primary"
          />
          <button
            type="submit"
            aria-label="결과명 저장"
            disabled={disabled}
            className="rounded p-1 text-primary disabled:text-disabled"
          >
            <Check size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="결과명 수정 취소"
            onClick={() => setEditing(false)}
            className="rounded p-1 text-muted"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
        {error && (
          <p role="alert" className="text-xs text-error">
            {error}
          </p>
        )}
      </form>
    );
  return (
    <div className="flex items-center gap-1.5">
      <span className="min-w-0 break-words text-sm font-medium text-text">
        {getAnalysisResultName(run)}
      </span>
      <button
        type="button"
        aria-label={`${index + 1}번 분석 결과명 수정`}
        disabled={disabled}
        onClick={() => {
          setName(getAnalysisResultName(run));
          setEditing(true);
        }}
        className="shrink-0 cursor-pointer rounded p-1 text-disabled hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed"
      >
        <Pencil size={12} aria-hidden="true" />
      </button>
    </div>
  );
}
export default function MissionAnalysisHistory({
  history,
  disabled,
  onView,
  confirmedRunId,
  onDelete,
  onDeleteSelected,
  onRename,
}) {
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState([]);
  const rows = filterAnalysisResults(history, query);
  const selected = selection.filter(id => history.some(run => run.id === id));
  const all = rows.length > 0 && rows.every(run => selected.includes(run.id));
  const some = rows.some(run => selected.includes(run.id));
  function toggleAll(checked) {
    setSelection(
      checked
        ? [...new Set([...selected, ...rows.map(run => run.id)])]
        : selected.filter(id => !rows.some(run => run.id === id))
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 pt-4">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="mr-auto shrink-0 text-sm text-text">
          전체 {history.length}개
          {query && <span className="ml-2 text-xs text-muted">검색 {rows.length}개</span>}
        </p>
        <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
          <div className="w-full max-w-full sm:w-96">
            <ListFilterBar
              value={searchInput}
              onValueChange={setSearchInput}
              onSearch={setQuery}
              onReset={() => setQuery('')}
              searchLabel="분석 결과 검색"
              showSearchLabel={false}
              placeholder="결과명, 데이터셋, 유형 검색"
              compact
            />
          </div>
          <button
            type="button"
            disabled={disabled || !selected.length}
            onClick={() => onDeleteSelected(selected)}
            className={destructiveButtonClass}
          >
            선택 삭제{selected.length > 0 ? ` (${selected.length})` : ''}
          </button>
        </div>
      </div>
      <div
        tabIndex={0}
        aria-label="분석 결과 목록 스크롤 영역"
        className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <table className="w-full table-fixed text-left text-xs">
          <caption className="sr-only">분석 결과 목록</caption>
          <colgroup>
            <col className="w-10" />
            <col />
            <col className="w-[14%]" />
            <col className="w-[14%]" />
            <col className="w-16 @3xl:w-20" />
            <col className="w-40" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-background text-muted">
            <tr>
              <th scope="col" className="border-b border-border px-2 py-2">
                <SelectionCheckbox
                  aria-label="분석 결과 전체 선택"
                  checked={all}
                  indeterminate={!all && some}
                  disabled={disabled || !rows.length}
                  onChange={event => toggleAll(event.target.checked)}
                />
              </th>
              {['분석 결과명', '분석 유형', '분석 조건', '결과', '관리'].map(label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-2 py-3 font-medium"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(run => {
              const index = history.findIndex(item => item.id === run.id);
              const summary = getAnalysisConditionSummary(run);
              return (
                <tr key={run.id} className="align-top hover:bg-background">
                  <td className="px-2 py-3">
                    <SelectionCheckbox
                      aria-label={`${index + 1}번 분석 결과 선택`}
                      checked={selected.includes(run.id)}
                      disabled={disabled}
                      onChange={event =>
                        setSelection(
                          event.target.checked
                            ? [...selected, run.id]
                            : selected.filter(id => id !== run.id)
                        )
                      }
                    />
                  </td>
                  <th scope="row" className="px-2 py-2.5 font-normal">
                    <ResultName run={run} index={index} disabled={disabled} onRename={onRename} />
                    <p className="mt-1 truncate text-xs text-muted" title={run.targetName}>
                      {run.targetName}
                    </p>
                    {run.id === confirmedRunId && (
                      <p className="mt-1 text-xs text-primary">현재 확정 결과</p>
                    )}
                  </th>
                  <td className="px-2 py-3 break-words text-text">
                    {run.method === 'sql' ? 'SQL 분석' : noCodeAnalysisLabel(run.analysisType)}
                  </td>
                  <td
                    className="px-2 py-3 text-muted"
                    title={run.method === 'sql' ? run.sql : summary}
                  >
                    <p className="line-clamp-2 break-words leading-5">{summary}</p>
                  </td>
                  <td
                    className="px-2 py-3 break-words text-primary @3xl:whitespace-nowrap"
                    title={run.error || undefined}
                  >
                    {run.status === 'error'
                      ? '실행 실패'
                      : Array.isArray(run.result)
                        ? `${run.result.length}개 컬럼`
                        : `${run.result.rows.length}행 · ${run.result.columns.length}열`}
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-1 whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`${index + 1}번 분석 결과 보기`}
                        disabled={!run.result || run.status === 'error'}
                        onClick={() => onView(run)}
                        className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
                      >
                        <Eye size={15} aria-hidden="true" />
                        결과 보기
                      </button>
                      <button
                        type="button"
                        aria-label={`${index + 1}번 분석 결과 삭제`}
                        aria-haspopup="dialog"
                        disabled={disabled}
                        onClick={() => onDelete(run)}
                        className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-error hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:text-disabled"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        삭제
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (
          <p className="py-12 text-center text-sm text-muted">
            {history.length ? '검색 결과가 없습니다.' : '저장된 분석 결과가 없습니다.'}
          </p>
        )}
      </div>
    </div>
  );
}
