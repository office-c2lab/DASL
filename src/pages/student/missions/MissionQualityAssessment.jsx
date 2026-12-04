import { supportsProfilingCheck } from '../../../services/profiling/profilingTypes.js';
import MissionQualityHistory from './MissionQualityHistory';
import { findDuplicateQualityReview } from './missionReviewState';
import { useId } from 'react';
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
  onTargetChange,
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

  const duplicate = findDuplicateQualityReview(
    issues,
    { runId: result.id, versionId: result.versionId, column: targetColumn, type: targetType },
    draft?.editingIssueId
  );
  function selectTarget(target) {
    switchTarget(storageKey, target);
    onTargetChange?.(useStudentMissionStore.getState().qualityReviewDrafts[storageKey]);
  }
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
      duplicate ||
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
      updateDraft({ notes: '', judgment: '', evidence: null, basisChanged: false });
      toast.success('품질 검토 결과가 등록되었습니다.');
    }
    onRegistered?.();
  }

  if (mode === 'history' || readOnly)
    return (
      <MissionQualityHistory
        storageKey={storageKey}
        result={result}
        stale={stale}
        readOnly={readOnly}
        onEdit={onEdit}
      />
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
          onChange={value => selectTarget({ column: value })}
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
          onChange={value => selectTarget({ column: targetColumn, type: value })}
          disabled={disabled}
        />
      </div>
      {draft?.basisChanged && (
        <p role="status" className="rounded-lg bg-background p-3 text-xs leading-5 text-text">
          분석 근거가 변경되었습니다. 작성 내용을 확인한 뒤 등록해 주세요.
        </p>
      )}
      {duplicate && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background p-3 text-xs text-text"
        >
          <p>이미 등록된 판단이 있습니다.</p>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              if (beginEdit(storageKey, duplicate.id)) onEdit?.();
            }}
            className="cursor-pointer font-medium text-primary disabled:text-disabled"
          >
            등록된 판단 수정
          </button>
        </div>
      )}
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
