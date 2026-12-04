import { supportsProfilingCheck } from './profilingTypes';
import MissionReviewReference from './MissionReviewReference';
import { useId } from 'react';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import { profilingChecks } from './missionProfiling';
import {
  getQualityReference,
  getQualityReferenceDetail,
  qualityJudgments,
} from './missionQualityReview';

const emptyIssues = [];

export default function MissionQualityAssessment({
  storageKey,
  result,
  stale,
  readOnly,
  mode = 'write',
  onRegistered,
  formId,
  onEdit,
}) {
  const notesId = useId();
  const switchTarget = useStudentMissionStore(state => state.switchQualityReviewTarget);
  const savedDraft = useStudentMissionStore(state => state.qualityReviewDrafts[storageKey]);
  const saveDraft = useStudentMissionStore(state => state.saveQualityReviewDraft);
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey] ?? emptyIssues);
  const addIssue = useStudentMissionStore(state => state.addQualityIssue);
  const beginEdit = useStudentMissionStore(state => state.beginQualityIssueEdit);
  const updateIssue = useStudentMissionStore(state => state.updateQualityIssue);
  const finishEdit = useStudentMissionStore(state => state.cancelQualityIssueEdit);
  const removeIssue = useStudentMissionStore(state => state.removeQualityIssue);
  const draft = savedDraft?.runId === result.id ? savedDraft : null;
  const notes = draft?.notes ?? '';
  const judgment = draft?.judgment ?? '';
  const defaultColumn = result.profiles.find(item =>
    (item.checks ?? result.checks).some(check => supportsProfilingCheck(item, check))
  )?.name;
  const targetColumn = result.columns.includes(draft?.column) ? draft.column : defaultColumn;
  const profile = result.profiles.find(item => item.name === targetColumn);
  const availableChecks = profilingChecks.filter(
    check =>
      (profile?.checks ?? result.checks).includes(check.value) &&
      supportsProfilingCheck(profile, check.value)
  );
  const targetType = availableChecks.some(check => check.value === draft?.type)
    ? draft.type
    : availableChecks[0]?.value;
  const disabled = stale || readOnly;
  const reference = getQualityReference(result, targetColumn, targetType);

  function updateDraft(changes) {
    if (disabled) return;
    saveDraft(storageKey, {
      ...draft,
      runId: result.id,
      column: targetColumn,
      type: targetType,
      notes,
      judgment,
      ...changes,
    });
  }
  function submit(event) {
    event.preventDefault();
    if (
      disabled ||
      !notes.trim() ||
      !qualityJudgments.some(item => item.value === judgment) ||
      !targetColumn ||
      !targetType ||
      !supportsProfilingCheck(profile, targetType)
    )
      return;
    const changes = {
      runId: result.id,
      versionId: result.versionId,
      column: targetColumn,
      type: targetType,
      judgment,
      notes: notes.trim(),
      reference,
      referenceDetail: getQualityReferenceDetail(result, targetColumn, targetType),
      referenceType: profile?.typeLabel ?? profile?.type,
    };
    if (draft?.editingIssueId) {
      if (!updateIssue(storageKey, draft.editingIssueId, changes)) {
        toast.error('수정할 검토 내역을 확인해 주세요.');
        return;
      }
      finishEdit(storageKey);
      toast.success('품질 검토 결과가 수정되었습니다.');
    } else {
      if (!addIssue(storageKey, { id: crypto.randomUUID(), ...changes })) {
        toast.error('현재 분석 결과와 검토 대상을 확인해 주세요.');
        return;
      }
      updateDraft({ notes: '', judgment: '' });
      toast.success('품질 검토 결과가 등록되었습니다.');
    }
    onRegistered?.();
  }

  if (mode === 'history' || readOnly)
    return (
      <div>
        <dl
          aria-label="판단별 검토 건수"
          aria-live="polite"
          className="mb-4 grid grid-cols-3 divide-x divide-border border-b border-border pb-4 text-center text-xs"
        >
          {qualityJudgments.map(item => (
            <div key={item.value} className={`min-w-0 px-2 ${item.className}`}>
              <dt className="whitespace-nowrap">{item.label}</dt>
              <dd className="mt-2 text-lg font-semibold tabular-nums">
                {issues.filter(issue => issue.judgment === item.value).length}건
              </dd>
            </div>
          ))}
        </dl>
        {issues.length ? (
          <ul className="space-y-3">
            {issues.map(issue => {
              const verdict = qualityJudgments.find(item => item.value === issue.judgment);
              return (
                <li key={issue.id} className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-sm font-semibold text-text">{issue.column}</p>
                        <span aria-hidden="true" className="text-xs text-disabled">
                          ·
                        </span>
                        <span className="text-xs text-muted">
                          {profilingChecks.find(check => check.value === issue.type)?.label ??
                            '이전 점검 항목'}
                        </span>
                      </div>
                    </div>
                    {!readOnly && (
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          disabled={stale || issue.runId !== result.id}
                          onClick={() => {
                            if (beginEdit(storageKey, issue.id)) onEdit?.();
                          }}
                          aria-label={`${issue.column} 검토 결과 수정`}
                          title={
                            issue.runId !== result.id
                              ? '이전 분석 기록은 수정할 수 없습니다.'
                              : '검토 결과 수정'
                          }
                          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeIssue(storageKey, issue.id)}
                          aria-label={`${issue.column} 검토 결과 삭제`}
                          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
                    {verdict && (
                      <span className={`font-medium ${verdict.className}`}>{verdict.label}</span>
                    )}
                    {issue.runId !== result.id && <span>이전 분석 기록</span>}
                  </div>
                  <details className="group mt-3 border-t border-border pt-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-text outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                      판단 근거 및 분석 시 주의사항
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className="shrink-0 transition-transform group-open:rotate-180"
                      />
                    </summary>
                    <p className="mt-3 text-sm leading-6 break-words whitespace-pre-wrap text-text">
                      {issue.notes}
                    </p>
                  </details>
                  <MissionReviewReference
                    reference={issue.reference}
                    detail={issue.referenceDetail}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-10 text-center text-sm text-muted">등록된 검토 내역이 없습니다.</p>
        )}
      </div>
    );

  return (
    <form id={formId} onSubmit={submit} className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium text-text">대상 컬럼</p>
        <CustomDropdown
          floating
          ariaLabel="대상 컬럼"
          value={targetColumn}
          options={result.profiles.map(item => ({
            value: item.name,
            label: item.name,
            disabled: !(item.checks ?? result.checks).some(check =>
              supportsProfilingCheck(item, check)
            ),
          }))}
          onChange={value => switchTarget(storageKey, { column: value })}
          disabled={disabled}
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-text">품질 점검 항목</p>
        <CustomDropdown
          floating
          ariaLabel="품질 점검 항목"
          value={targetType}
          options={availableChecks}
          onChange={value => switchTarget(storageKey, { column: targetColumn, type: value })}
          disabled={disabled}
        />
      </div>
      {!availableChecks.length && (
        <p role="status" className="text-xs text-muted">
          이 컬럼에 적용할 수 있는 점검 항목이 없습니다. 다른 컬럼을 선택해 주세요.
        </p>
      )}
      <fieldset disabled={disabled || !availableChecks.length} className="space-y-2">
        <legend className="mb-2 text-sm font-medium text-text">품질 판단 결과</legend>
        {qualityJudgments.map(item => (
          <label
            key={item.value}
            className={`flex items-start gap-3 rounded-lg border bg-surface p-3 transition-colors ${disabled ? 'text-disabled' : 'cursor-pointer hover:bg-background'} ${judgment === item.value ? 'border-primary' : 'border-border'}`}
          >
            <SelectionCheckbox
              type="radio"
              name={`${notesId}-judgment`}
              value={item.value}
              checked={judgment === item.value}
              onChange={() => updateDraft({ judgment: item.value })}
              disabled={disabled}
              aria-label={item.label}
              className="mt-0.5"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-text">{item.label}</span>
              <span className="mt-1 block text-xs leading-5 text-muted">{item.description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div>
        <label htmlFor={notesId} className="mb-2 block text-sm font-medium text-text">
          판단 근거 및 분석 시 주의사항
        </label>
        <textarea
          id={notesId}
          value={notes}
          onChange={event => updateDraft({ notes: event.target.value })}
          required
          maxLength={2000}
          disabled={disabled}
          rows={3}
          placeholder="어떤 근거로 판단했으며 실제 분석에 어떤 영향을 줄 수 있는지 작성하세요."
          className="block w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-6 text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary disabled:bg-background"
        />
      </div>
    </form>
  );
}
