import { useId, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import { profilingChecks } from './missionProfiling';

const emptyIssues = [];
export default function MissionQualityAssessment({ storageKey, result, stale, readOnly }) {
  const [column, setColumn] = useState('');
  const [issueType, setIssueType] = useState('missing');
  const [notes, setNotes] = useState('');
  const notesId = useId();
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey] ?? emptyIssues);
  const addIssue = useStudentMissionStore(state => state.addQualityIssue);
  const removeIssue = useStudentMissionStore(state => state.removeQualityIssue);
  const availableChecks = profilingChecks.filter(check => result?.checks.includes(check.value));
  const targetColumn = result?.columns.includes(column) ? column : (result?.columns[0] ?? '');
  const targetType = availableChecks.some(check => check.value === issueType)
    ? issueType
    : (availableChecks[0]?.value ?? '');
  const disabled = !result || stale || readOnly;

  function submit(event) {
    event.preventDefault();
    if (disabled || !notes.trim() || !targetColumn || !targetType) return;
    addIssue(storageKey, {
      id: crypto.randomUUID(),
      runId: result.id,
      versionId: result.versionId,
      column: targetColumn,
      type: targetType,
      notes: notes.trim(),
    });
    setNotes('');
    toast.success('품질 검토 결과가 등록되었습니다.');
  }

  return (
    <div>
      <p className="text-xs leading-5 text-muted">
        분석 결과를 바탕으로 발견한 품질 문제를 등록해 주세요.
      </p>
      {!result && (
        <p className="mt-2 text-xs text-muted">
          프로파일링을 실행하면 검토 결과를 등록할 수 있습니다.
        </p>
      )}
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs text-muted">대상 컬럼</p>
            <CustomDropdown
              ariaLabel="대상 컬럼"
              value={targetColumn}
              options={result?.columns ?? []}
              onChange={setColumn}
              disabled={disabled}
              placeholder="프로파일링 후 선택"
            />
          </div>
          <div>
            <p className="mb-1.5 text-xs text-muted">품질 문제 유형</p>
            <CustomDropdown
              ariaLabel="품질 문제 유형"
              value={targetType}
              options={availableChecks}
              onChange={setIssueType}
              disabled={disabled}
              placeholder="프로파일링 후 선택"
            />
          </div>
        </div>
        <div>
          <label htmlFor={notesId} className="mb-1.5 block text-xs text-muted">
            판단 근거 및 분석 시 주의사항
          </label>
          <textarea
            id={notesId}
            value={notes}
            onChange={event => setNotes(event.target.value)}
            required
            maxLength={2000}
            disabled={disabled}
            rows={3}
            placeholder="어떤 문제를 발견했으며 분석에 어떤 영향을 줄 수 있는지 작성하세요."
            className="block w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-6 text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary disabled:bg-background disabled:text-disabled"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={disabled || !notes.trim()}
            className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            검토 결과 등록
          </button>
        </div>
      </form>
      <div className="mt-4 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">등록한 품질 검토 결과</h3>
          <span role="status" className="text-xs text-muted">
            {issues.length}건
          </span>
        </div>
        {issues.length ? (
          <ul className="mt-2 divide-y divide-border">
            {issues.map(issue => (
              <li key={issue.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-text">{issue.column}</span>
                    <span className="rounded-full bg-background px-2 py-1 text-muted">
                      {profilingChecks.find(check => check.value === issue.type)?.label}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap text-muted">
                    {issue.notes}
                  </p>
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => removeIssue(storageKey, issue.id)}
                    aria-label={`${issue.column} 품질 검토 결과 삭제`}
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background hover:text-text"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-xs text-muted">등록된 품질 검토 결과가 없습니다.</p>
        )}
      </div>
    </div>
  );
}
