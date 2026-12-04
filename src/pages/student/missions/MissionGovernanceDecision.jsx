import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import {
  getGovernanceReadiness,
  getGovernanceUsageRule,
  normalizeGovernanceDecision,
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
  readOnly,
}) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  const formId = useId();
  const notesId = useId();
  const saveDecision = useStudentMissionStore(state => state.saveGovernanceDecision);
  const completeReview = useStudentMissionStore(state => state.completeGovernanceReview);
  const decision = normalizeGovernanceDecision(review?.decision ?? emptyDecision);
  const readiness = getGovernanceReadiness(review);
  const completed = Boolean(review?.completed && readiness.canComplete);
  const source = {
    versionId: version.id,
    fileAssetId: version.fileAssetId,
    columns: version.columns,
  };

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const trigger = document.activeElement;
    panelRef.current?.focus({ preventScroll: true });
    function onKeyDown(event) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        closeRef.current();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  function update(changes) {
    if (disabled) return;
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
    if (disabled || !readiness.canComplete || completed) return;
    if (completeReview(storageKey, source))
      toast.success('보안 및 거버넌스 판단이 완료되었습니다.');
  }

  return (
    <aside
      id={id}
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      tabIndex={-1}
      aria-labelledby={`${formId}-title`}
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm min-h-0 min-w-0 flex-col overflow-hidden border border-border bg-surface shadow-xl shadow-navy/10 outline-none xl:static xl:z-auto xl:h-full xl:w-auto xl:max-h-none xl:max-w-none xl:rounded-2xl xl:shadow-none"
    >
      <div className="shrink-0 px-5 pt-5">
        <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
          <h2 id={`${formId}-title`} className="text-base font-semibold text-text">
            보안 및 거버넌스 판단
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="보안 및 거버넌스 판단 패널 닫기"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <form
        id={formId}
        onSubmit={submit}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5"
      >
        <fieldset disabled={disabled}>
          <legend className="mb-3 text-sm font-medium text-text">민감도 분류</legend>
          <div className="grid grid-cols-3 gap-2">
            {governanceSensitivityOptions.map(option => (
              <label
                key={option.value}
                className={`relative flex min-h-10 items-center justify-center rounded-lg border px-2 py-2 text-center text-xs font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${decision.sensitivity === option.value ? 'border-primary bg-soft-blue text-primary' : 'border-border bg-surface text-muted'}`}
              >
                <input
                  type="radio"
                  name={`${formId}-sensitivity`}
                  value={option.value}
                  checked={decision.sensitivity === option.value}
                  onChange={() => update({ sensitivity: option.value })}
                  disabled={disabled}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={disabled} className="border-t border-border pt-5">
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
                    className={`flex items-center gap-2.5 text-sm ${disabled || blocked ? 'cursor-not-allowed text-disabled' : 'cursor-pointer text-text'}`}
                  >
                    <SelectionCheckbox
                      checked={!blocked && decision.allowedUses.includes(option.value)}
                      onChange={event => toggleUsage(option.value, event.target.checked)}
                      disabled={disabled || blocked}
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
            disabled={disabled}
            required
            maxLength={2000}
            rows={4}
            placeholder="데이터 특성과 활용 목적을 근거로 민감도와 활용 범위를 판단한 이유를 작성하세요."
            className="block w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-6 text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary disabled:bg-background"
          />
        </div>
      </form>
      {!readOnly && (
        <footer className="shrink-0 bg-surface px-5 pb-5">
          <button
            type="submit"
            form={formId}
            disabled={disabled || !readiness.canComplete || completed}
            title={readiness.reason || undefined}
            className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled"
          >
            {completed ? '판단 완료됨' : '판단 완료'}
          </button>
        </footer>
      )}
    </aside>
  );
}
