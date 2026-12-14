import { useState } from 'react';
import { analysisTypeIcons } from './missionAnalysisIcons';
import MissionWorkHistoryTable from '../shared/MissionWorkHistoryTable';
import { Eye, Trash2, Pencil, Check, X } from 'lucide-react';
import { noCodeAnalysisLabel } from './missionNoCodeAnalysis';
import { getAnalysisResultName, getAnalysisConditionSummary } from './missionAnalysisResultsList';
import { getAnalysisResultTable } from './missionAnalysisResultData';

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
      <span className="min-w-0 break-words text-xs font-semibold text-text">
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
export default function MissionAnalysisHistory({ history, disabled, onView, onDelete, onRename }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        tabIndex={0}
        aria-label="분석 결과 목록 스크롤 영역"
        className="min-h-0 flex-1 overflow-auto overscroll-contain"
      >
        {history.length ? (
          <MissionWorkHistoryTable
            caption={`분석 결과 목록 ${history.length}개`}
            columns={[
              ['순서', 'w-12'],
              ['분석 결과명', 'w-48'],
              ['분석 유형', 'w-52'],
              ['분석 조건', 'min-w-48'],
              ['결과', 'w-32'],
              ['관리', 'w-36'],
            ]}
          >
            {history.map((run, index) => {
              const table = getAnalysisResultTable(run);
              const conditions = getAnalysisConditionSummary(run);
              const TypeIcon =
                analysisTypeIcons[run.analysisType ?? 'basic'] ?? analysisTypeIcons.basic;
              return (
                <tr key={run.id} className="align-top hover:bg-background">
                  <td className="px-3 py-4 text-muted tabular-nums">{index + 1}</td>
                  <th scope="row" className="px-3 py-4 font-semibold break-keep">
                    <ResultName run={run} index={index} disabled={disabled} onRename={onRename} />
                  </th>
                  <td className="px-3 py-4 break-words text-text">
                    <span className="flex items-center gap-2">
                      <TypeIcon size={15} className="shrink-0 text-muted" aria-hidden="true" />
                      <span>
                        {run.method && run.method !== 'basic'
                          ? '분석 결과'
                          : noCodeAnalysisLabel(run.analysisType)}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-4 leading-5 break-words text-muted" title={conditions}>
                    {conditions}
                  </td>
                  <td className="px-3 py-4 leading-5 font-medium whitespace-nowrap text-primary tabular-nums">
                    {table.rows.length.toLocaleString('ko-KR')}행 ·{' '}
                    {table.columns.length.toLocaleString('ko-KR')}열
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-2 whitespace-nowrap">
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
                        className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:text-disabled"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </MissionWorkHistoryTable>
        ) : (
          <p className="py-14 text-center text-sm text-muted">분석 완료한 결과가 없습니다.</p>
        )}
      </div>
    </div>
  );
}
