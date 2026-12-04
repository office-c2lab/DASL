import { hasReviewTarget } from './missionReviewEvidence';
import {
  getReviewReadiness,
  isCurrentQualityReview,
  findDuplicateQualityReview,
  canRegisterQualityDraft,
  getPendingQualityDrafts,
  hasPendingQualityDraft,
  qualityDraftContext,
} from './missionReviewState';
import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import MissionQualityAssessment from './MissionQualityAssessment';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import './MissionQualityReviewDrawer.css';

const emptyIssues = [];

export default function MissionQualityReviewDrawer({
  id,
  dataset,
  storageKey,
  result,
  stale,
  reviewed,
  readOnly,
  onClose,
  onTargetChange,
}) {
  const [tab, setTab] = useState(() => (reviewed || readOnly ? 'history' : 'write'));
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  const titleId = useId();
  const completeReview = useStudentMissionStore(state => state.completeProfilingReview);
  const resumeDraft = useStudentMissionStore(state => state.resumeQualityReviewDraft);
  const discardDraft = useStudentMissionStore(state => state.discardQualityReviewDraft);
  const cancelEdit = useStudentMissionStore(state => state.cancelQualityIssueEdit);
  const draft = useStudentMissionStore(state => state.qualityReviewDrafts[storageKey]);
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey] ?? emptyIssues);
  const conditions = useStudentMissionStore(state => state.profilingDrafts[storageKey]);
  const draftBank = useStudentMissionStore(state => state.qualityReviewDraftBank[storageKey]);
  const readiness = getReviewReadiness({
    result,
    conditions,
    issues,
    activeDraft: draft,
    draftBank,
  });
  const viewOnly = readOnly;
  const activeTab = viewOnly ? 'history' : tab;
  const formId = `${titleId}-form`;
  const editing = draft?.runId === result.id && Boolean(draft.editingIssueId);
  const duplicate =
    draft &&
    findDuplicateQualityReview(
      issues,
      { ...draft, versionId: result.versionId },
      draft.editingIssueId
    );
  const canRegister =
    !duplicate && !stale && Boolean(draft) && canRegisterQualityDraft(draft, result);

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

  function showWrite() {
    const state = useStudentMissionStore.getState();
    const active = state.qualityReviewDrafts[storageKey];
    if (!hasPendingQualityDraft(active) || !hasReviewTarget(result, active.column, active.type)) {
      const pending = getPendingQualityDrafts(
        result,
        active,
        state.qualityReviewDraftBank[storageKey]
      ).find(item => !item.unavailable && hasReviewTarget(result, item.column, item.type));
      if (pending) resumeDraft(storageKey, qualityDraftContext(pending));
    }
    setTab('write');
    onTargetChange?.(useStudentMissionStore.getState().qualityReviewDrafts[storageKey]);
  }
  const completionReason = reviewed
    ? '현재 분석의 검토가 완료되었습니다.'
    : stale
      ? '현재 조건으로 프로파일링을 다시 실행해 주세요.'
      : readiness.reason;
  function complete() {
    if (viewOnly || stale || !readiness.canComplete) return;
    if (completeReview(storageKey, result.id)) {
      onClose();
      toast.success('데이터셋 검토가 완료되었습니다.');
    }
  }

  return (
    <aside
      id={id}
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-label={`${dataset.name} 데이터 품질 검토`}
      tabIndex={-1}
      className="mission-quality-drawer fixed inset-y-0 right-0 z-40 flex w-full max-w-sm min-h-0 flex-col overflow-hidden border border-border bg-surface text-text shadow-xl shadow-navy/10 outline-none xl:static xl:z-auto xl:h-full xl:w-auto xl:max-w-none xl:rounded-2xl xl:shadow-none"
    >
      <header className="flex shrink-0 items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <h2 id={titleId} className="text-base font-semibold">
            데이터 품질 검토
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            분석 결과를 바탕으로 데이터 품질을 판단하세요.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="품질 검토 패널 닫기"
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <nav aria-label="품질 검토 메뉴" className="flex shrink-0 gap-4 border-b border-border px-5">
        <button
          type="button"
          disabled={viewOnly}
          aria-pressed={activeTab === 'write'}
          onClick={showWrite}
          className={`flex h-12 cursor-pointer items-center border-b-2 px-1 text-sm font-semibold disabled:cursor-not-allowed disabled:text-disabled ${activeTab === 'write' ? 'border-primary text-primary' : 'border-surface text-muted'}`}
        >
          판단 작성
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'history'}
          onClick={() => setTab('history')}
          className={`flex h-12 cursor-pointer items-center border-b-2 px-1 text-sm font-semibold ${activeTab === 'history' ? 'border-primary text-primary' : 'border-surface text-muted'}`}
        >
          검토 내역 {issues.filter(issue => isCurrentQualityReview(issue, result)).length}
        </button>
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
        <MissionQualityAssessment
          storageKey={storageKey}
          result={result}
          stale={stale}
          readOnly={viewOnly}
          mode={activeTab}
          formId={formId}
          onRegistered={() => setTab('history')}
          onEdit={showWrite}
          onTargetChange={onTargetChange}
        />
      </div>
      {!viewOnly && (
        <footer
          aria-label="품질 검토 작업"
          className="shrink-0 space-y-2 border-t border-border bg-surface px-5 py-3"
        >
          {activeTab === 'history' && completionReason && (
            <p id={`${titleId}-reason`} role="status" className="text-xs leading-5 text-text">
              {completionReason}
            </p>
          )}
          {activeTab === 'write' ? (
            <div className="flex gap-2">
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    cancelEdit(storageKey);
                    setTab('history');
                  }}
                  className={secondaryButtonClass}
                >
                  수정 취소
                </button>
              )}
              {!editing && draft?.runId === result.id && hasPendingQualityDraft(draft) && (
                <button
                  type="button"
                  onClick={() => {
                    discardDraft(storageKey, qualityDraftContext(draft));
                    showWrite();
                  }}
                  className={`${secondaryButtonClass} shrink-0`}
                >
                  작성 취소
                </button>
              )}
              <button
                type="submit"
                form={formId}
                disabled={!canRegister}
                className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled"
              >
                {editing ? '수정 사항 저장' : '검토 결과 등록'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={stale || !readiness.canComplete || reviewed}
              aria-describedby={completionReason ? `${titleId}-reason` : undefined}
              onClick={complete}
              className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled"
            >
              {reviewed ? '검토 완료됨' : '검토 완료'}
            </button>
          )}
        </footer>
      )}
    </aside>
  );
}
