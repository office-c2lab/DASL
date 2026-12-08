import MissionGovernanceHistory from './MissionGovernanceHistory';
import { useId, useState } from 'react';
import ReviewPanel from '../../../../layout/ReviewPanel';
import ReviewPanelActions from '../../../../components/review/ReviewPanelActions';
import { getReviewMode } from '../../../../components/review/reviewUiState';
import { toast } from 'sonner';
import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import {
  getGovernanceReadiness,
  getGovernanceUsageRule,
  normalizeGovernanceDecision,
  getRegisteredGovernanceReview,
  hasPendingGovernanceDecision,
  governanceSensitivityOptions,
  governanceUsageOptions,
} from './missionGovernance';

const emptyDecision = { sensitivity: '', allowedUses: [], rationale: '' };

export default function MissionGovernanceDecision({
  id,
  onClose,
  storageKey,
  version,
  review,
  disabled,
  disabledReason,
  readOnly,
}) {
  const [attempted, setAttempted] = useState(false);
  const formId = useId();
  const notesId = useId();
  const saveDecision = useStudentMissionStore(state => state.saveGovernanceDecision);
  const beginEdit = useStudentMissionStore(state => state.beginGovernanceReviewEdit);
  const cancelEdit = useStudentMissionStore(state => state.cancelGovernanceReviewEdit);
  const completeReview = useStudentMissionStore(state => state.completeGovernanceReview);
  const registration = getRegisteredGovernanceReview(review);
  const registered = Boolean(registration);
  const editing = Boolean(review?.editing);
  const mode = getReviewMode({ registered, editing });
  const decision = normalizeGovernanceDecision(
    (mode === 'view' ? registration.decision : review?.decision) ?? emptyDecision
  );
  const readiness = getGovernanceReadiness(review);
  const inputsDisabled = disabled || mode === 'view';
  const pending = hasPendingGovernanceDecision(review);
  const source = {
    versionId: version.id,
    fileAssetId: version.fileAssetId,
    columns: version.columns,
  };

  function startEdit() {
    setAttempted(false);
    beginEdit(storageKey, source);
  }
  function cancel() {
    setAttempted(false);
    cancelEdit(storageKey, source);
  }

  function update(changes) {
    if (inputsDisabled) return;
    saveDecision(storageKey, { ...source, decision: { ...decision, ...changes } });
  }
  function toggleUsage(value, checked) {
    update({
      allowedUses: checked
        ? [...new Set([...decision.allowedUses, value])]
        : decision.allowedUses.filter(item => item !== value),
    });
  }
  function submit(event) {
    event.preventDefault();
    if (disabled || mode === 'view') return;
    setAttempted(true);
    if (!readiness.canComplete) {
      if (readiness.field === 'rationale') document.getElementById(notesId)?.focus();
      if (readiness.field === 'sensitivity')
        event.currentTarget.querySelector('input[type="radio"]')?.focus();
      if (readiness.field === 'allowedUses')
        event.currentTarget.querySelector('input[type="checkbox"]:not(:disabled)')?.focus();
      return;
    }
    if (completeReview(storageKey, source)) {
      toast.success(
        editing
          ? '보안 및 거버넌스 검토 결과가 수정되었습니다.'
          : '보안 및 거버넌스 검토가 완료되었습니다.'
      );
      setAttempted(false);
    } else {
      toast.error('현재 데이터셋 버전과 검토 내용을 확인해 주세요.');
    }
  }

  return (
    <ReviewPanel
      id={id}
      title="보안 및 거버넌스 판단"
      onClose={onClose}
      footer={
        !readOnly && (
          <ReviewPanelActions
            formId={formId}
            registered={registered}
            editing={editing}
            pending={pending}
            onEdit={startEdit}
            onCancel={cancel}
            disabled={disabled}
            message={
              disabledReason || (attempted && !readiness.canComplete ? readiness.reason : '')
            }
            label="보안 및 거버넌스 판단 작업"
          />
        )
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-5">
        <fieldset disabled={inputsDisabled}>
          <legend className="mb-3 text-sm font-medium text-text">민감도 분류</legend>
          <div className="space-y-3">
            {governanceSensitivityOptions.map(option => (
              <label
                key={option.value}
                className={`flex items-start gap-3 rounded-xl border bg-surface p-3 transition-colors ${inputsDisabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-background'} ${decision.sensitivity === option.value ? 'border-primary' : 'border-border'}`}
              >
                <SelectionCheckbox
                  type="radio"
                  name={`${formId}-sensitivity`}
                  value={option.value}
                  checked={decision.sensitivity === option.value}
                  onChange={() => update({ sensitivity: option.value })}
                  disabled={inputsDisabled}
                  aria-label={option.label}
                  aria-describedby={`${formId}-sensitivity-${option.value}`}
                  className="mt-0.5"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-text">{option.label}</span>
                  <span
                    id={`${formId}-sensitivity-${option.value}`}
                    className="mt-1 block text-xs leading-5 text-muted"
                  >
                    {option.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={inputsDisabled} className="border-t border-border pt-5">
          <legend className="sr-only">활용 가능 범위</legend>
          <p aria-hidden="true" className="mb-3 text-sm font-medium text-text">
            활용 가능 범위
          </p>
          <div className="space-y-4">
            {governanceUsageOptions.map(option => {
              const rule = getGovernanceUsageRule(decision.sensitivity, option.value);
              const blocked = rule.status === 'blocked';
              const descriptionId = `${formId}-usage-${option.value}`;
              return (
                <div key={option.value}>
                  <label
                    title={rule.message || undefined}
                    className={`flex items-center gap-2.5 text-sm ${inputsDisabled || blocked ? 'cursor-not-allowed text-disabled' : 'cursor-pointer text-text'}`}
                  >
                    <SelectionCheckbox
                      checked={!blocked && decision.allowedUses.includes(option.value)}
                      onChange={event => toggleUsage(option.value, event.target.checked)}
                      disabled={inputsDisabled || blocked}
                      aria-label={option.label}
                      aria-describedby={rule.status === 'conditional' ? descriptionId : undefined}
                    />
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      {option.label}
                      {rule.status === 'conditional' && (
                        <span className="rounded-md bg-soft-blue px-1.5 py-0.5 text-xs font-medium text-primary">
                          조건부
                        </span>
                      )}
                    </span>
                  </label>
                  {rule.status === 'conditional' && (
                    <p id={descriptionId} className="mt-1 pl-8 text-xs leading-5 text-muted">
                      {rule.message}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
        <div className="border-t border-border pt-5">
          <label htmlFor={notesId} className="mb-3 block text-sm font-medium text-text">
            판단 근거
          </label>
          <textarea
            id={notesId}
            value={decision.rationale}
            onChange={event => update({ rationale: event.target.value })}
            disabled={inputsDisabled}
            required
            maxLength={2000}
            rows={4}
            placeholder="데이터 특성과 활용 목적을 근거로 민감도와 활용 범위를 판단한 이유를 작성하세요."
            className="block w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-6 text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary disabled:bg-background"
          />
          <p className="mt-2 text-xs leading-5 break-keep text-muted">
            학생의 판단은 교육용 실습 결과이며 실제 데이터 접근 및 반출 정책에는 영향을 미치지
            않습니다.
          </p>
        </div>
      </form>
      <MissionGovernanceHistory storageKey={storageKey} />
    </ReviewPanel>
  );
}
