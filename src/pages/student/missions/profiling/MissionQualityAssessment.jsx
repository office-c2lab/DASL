import { v4 as uuidv4 } from 'uuid';
import { hasReviewTarget } from './missionReviewEvidence';
import { getAnalysisReviewTarget, isAnalysisReviewTarget } from './missionReviewScope';
import {
  findDuplicateQualityReview,
  hasPendingQualityDraft,
  getQualityReviewEditor,
  getQualityRegistrationReadiness,
} from './missionReviewState';
import { useId } from 'react';
import { toast } from 'sonner';
import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import {
  sourceSensitivityOptions,
  sourceUsageOptions,
  getSourceUsageRule,
} from './missionSensitivity';
import MissionGovernanceUsageBadge from '../governance/MissionGovernanceUsageBadge';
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
  onRegistered,
  formId,
  onEdit,
  onValidationError,
}) {
  const notesId = useId();
  const savedDraft = useStudentMissionStore(state => state.qualityReviewDrafts[storageKey]);
  const saveDraft = useStudentMissionStore(state => state.saveQualityReviewDraft);
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey] ?? emptyIssues);
  const addIssue = useStudentMissionStore(state => state.addQualityIssue);
  const beginEdit = useStudentMissionStore(state => state.beginQualityIssueEdit);
  const updateIssue = useStudentMissionStore(state => state.updateQualityIssue);
  const finishEdit = useStudentMissionStore(state => state.cancelQualityIssueEdit);
  const draft = getQualityReviewEditor({ result, activeDraft: savedDraft, issues, readOnly });
  const notes = draft?.notes ?? '';
  const judgment = draft?.judgment ?? '';
  const sourceSensitivity = draft?.sourceSensitivity ?? '';
  const sourceAllowedUses = draft?.sourceAllowedUses ?? [];
  const legacy =
    draft && !isAnalysisReviewTarget(draft.column, draft.type) && hasPendingQualityDraft(draft);
  const target = legacy
    ? { column: draft.column, type: draft.type, columns: [draft.column], checks: [draft.type] }
    : getAnalysisReviewTarget(result ?? { columns: [], checks: [] });
  const targetColumn = target.column;
  const targetType = target.type;
  const profile = result?.profiles.find(item => item.name === targetColumn);
  const available = hasReviewTarget(result, targetColumn, targetType);
  const disabled = !result || !available || stale || readOnly;
  const reference = getQualityReference(result, targetColumn, targetType);

  const duplicate =
    result &&
    findDuplicateQualityReview(
      issues,
      { runId: result.id, versionId: result.versionId, column: targetColumn, type: targetType },
      draft?.editingIssueId
    );
  function updateDraft(changes) {
    if (disabled) return;
    onValidationError?.('');
    saveDraft(storageKey, {
      ...draft,
      runId: result.id,
      ...target,
      notes,
      judgment,
      sourceSensitivity,
      sourceAllowedUses,
      ...changes,
    });
  }
  function submit(event) {
    event.preventDefault();
    if (disabled) return;
    const validation = getQualityRegistrationReadiness({
      result,
      draft: { ...draft, ...target },
      issues,
    });
    if (!validation.canRegister) {
      onValidationError?.(validation.reason);
      if (validation.field === 'notes') document.getElementById(notesId)?.focus();
      if (validation.field === 'judgment')
        event.currentTarget.elements.namedItem(`${notesId}-judgment`)?.[0]?.focus();
      if (validation.field === 'sourceSensitivity')
        event.currentTarget.elements.namedItem(`${notesId}-sensitivity`)?.[0]?.focus();
      return;
    }
    onValidationError?.('');
    const changes = {
      runId: result.id,
      versionId: result.versionId,
      ...target,
      judgment,
      sourceSensitivity,
      sourceAllowedUses: [...sourceAllowedUses],
      notes: notes.trim(),
      reference,
      referenceDetail: getQualityReferenceDetail(result, targetColumn, targetType),
      referenceType: legacy ? (profile?.typeLabel ?? profile?.type) : '분석 범위 전체',
    };
    if (draft?.editingIssueId) {
      if (!updateIssue(storageKey, draft.editingIssueId, changes)) {
        toast.error('수정할 검토 내역을 확인해 주세요.');
        return;
      }
      finishEdit(storageKey);
      toast.success('품질 검토 결과가 수정되었습니다.');
    } else {
      if (!addIssue(storageKey, { id: uuidv4(), ...changes })) {
        toast.error('현재 분석 결과와 검토 대상을 확인해 주세요.');
        return;
      }
      updateDraft({
        notes: '',
        judgment: '',
        sourceSensitivity: '',
        sourceAllowedUses: [],
        evidence: null,
        basisChanged: false,
      });
      toast.success('품질 검토 결과가 등록되었습니다.');
    }
    onRegistered?.();
  }

  return (
    <form id={formId} onSubmit={submit} noValidate className="space-y-4">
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
      {!available && (
        <p role="status" className="text-xs text-muted">
          {result
            ? '현재 분석에서 검토할 수 없는 범위입니다. 분석 조건을 확인해 주세요.'
            : '프로파일링을 실행한 뒤 작성해 주세요.'}
        </p>
      )}
      <fieldset disabled={disabled} className="space-y-2">
        <legend className="mb-2 text-sm font-medium text-text">원본 데이터 민감도 분류</legend>
        {sourceSensitivityOptions.map(option => (
          <label
            key={option.value}
            className={`flex items-start gap-3 rounded-lg border bg-surface p-3 ${sourceSensitivity === option.value ? 'border-primary' : 'border-border'} ${disabled ? 'text-disabled' : 'cursor-pointer hover:bg-background'}`}
          >
            <SelectionCheckbox
              type="radio"
              name={`${notesId}-sensitivity`}
              checked={sourceSensitivity === option.value}
              onChange={() =>
                updateDraft({
                  sourceSensitivity: option.value,
                  sourceAllowedUses: sourceAllowedUses.filter(
                    value => getSourceUsageRule(option.value, value).status !== 'blocked'
                  ),
                })
              }
              disabled={disabled}
              aria-label={option.label}
              className="mt-0.5"
            />
            <span>
              <span className="block text-sm font-medium">{option.label}</span>
              <span className="mt-1 block text-xs leading-5 text-muted">{option.description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset disabled={disabled} className="space-y-3 border-t border-border pt-4">
        <legend className="text-sm font-medium text-text">원본 데이터 활용 범위</legend>
        {sourceUsageOptions.map(option => {
          const rule = getSourceUsageRule(sourceSensitivity, option.value);
          const blocked = rule.status === 'blocked';
          return (
            <div key={option.value} className="flex flex-wrap items-center gap-2">
              <label
                className={`flex items-center gap-2.5 text-sm ${disabled || blocked ? 'text-disabled' : 'cursor-pointer text-text'}`}
              >
                <SelectionCheckbox
                  checked={!blocked && sourceAllowedUses.includes(option.value)}
                  disabled={disabled || blocked}
                  onChange={event =>
                    updateDraft({
                      sourceAllowedUses: event.target.checked
                        ? [...sourceAllowedUses, option.value]
                        : sourceAllowedUses.filter(value => value !== option.value),
                    })
                  }
                  aria-label={option.label}
                />
                {option.label}
              </label>
              {(blocked || rule.status === 'conditional') && (
                <MissionGovernanceUsageBadge
                  blocked={blocked}
                  message={rule.message}
                  optionLabel={option.label}
                />
              )}
            </div>
          );
        })}
      </fieldset>
      <div>
        <fieldset disabled={disabled || !available} className="space-y-2">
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
      </div>
      <div className="border-t border-border pt-4">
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
