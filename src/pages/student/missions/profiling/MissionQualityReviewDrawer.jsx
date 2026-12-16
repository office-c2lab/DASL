import { hasReviewTarget } from './missionReviewEvidence';
import {
  getPendingQualityDrafts,
  getQualityReviewEditor,
  hasPendingQualityDraft,
  qualityDraftContext,
} from './missionReviewState';
import { useId, useState } from 'react';
import ReviewPanel from '../../../../layout/ReviewPanel';
import ReviewPanelActions from '../../../../components/review/ReviewPanelActions';
import { getReviewMode } from '../../../../components/review/reviewUiState';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import MissionQualityAssessment from './MissionQualityAssessment';

const emptyIssues = [];

export default function MissionQualityReviewDrawer({
  id,
  dataset,
  storageKey,
  result,
  stale,
  readOnly,
  onClose,
  onTargetChange,
  embedded = false,
  profilingAction,
  needsProfiling = false,
  disabled = false,
}) {
  const [validationError, setValidationError] = useState('');
  const formId = useId();
  const beginEdit = useStudentMissionStore(state => state.beginQualityIssueEdit);
  const completeReview = useStudentMissionStore(state => state.completeProfilingReview);
  const resumeDraft = useStudentMissionStore(state => state.resumeQualityReviewDraft);
  const discardDraft = useStudentMissionStore(state => state.discardQualityReviewDraft);
  const cancelEdit = useStudentMissionStore(state => state.cancelQualityIssueEdit);
  const activeDraft = useStudentMissionStore(state => state.qualityReviewDrafts[storageKey]);
  const issues = useStudentMissionStore(state => state.qualityIssues[storageKey] ?? emptyIssues);
  const editor = getQualityReviewEditor({ result, activeDraft, issues, readOnly });
  const pending = Boolean(
    result && activeDraft?.runId === result.id && hasPendingQualityDraft(activeDraft)
  );
  const registered = Boolean(editor?.editingIssueId);
  const editing = Boolean(pending && activeDraft.editingIssueId);
  const mode = getReviewMode({ registered, editing });

  function startEdit() {
    setValidationError('');
    if (editor?.editingIssueId) beginEdit(storageKey, editor.editingIssueId);
  }
  function syncEditor() {
    if (!result) return;
    const state = useStudentMissionStore.getState();
    const current = state.qualityReviewDrafts[storageKey];
    if (
      !hasPendingQualityDraft(current) ||
      !hasReviewTarget(result, current.column, current.type)
    ) {
      const next = getPendingQualityDrafts(
        result,
        current,
        state.qualityReviewDraftBank[storageKey]
      ).find(item => !item.unavailable && hasReviewTarget(result, item.column, item.type));
      if (next) resumeDraft(storageKey, qualityDraftContext(next));
    }
    onTargetChange?.(useStudentMissionStore.getState().qualityReviewDrafts[storageKey]);
  }
  function finishRegistration() {
    if (!result) return;
    setValidationError('');
    completeReview(storageKey, result.id);
    syncEditor();
  }
  function cancel() {
    if (!result) return;
    setValidationError('');
    if (activeDraft?.editingIssueId) cancelEdit(storageKey);
    else if (activeDraft) discardDraft(storageKey, qualityDraftContext(activeDraft));
    completeReview(storageKey, result.id);
    syncEditor();
  }

  return (
    <ReviewPanel
      id={id}
      embedded={embedded}
      title="데이터 품질 검토"
      description="분석 결과를 바탕으로 데이터 품질을 판단하세요."
      ariaLabel={`${dataset.name} 데이터 품질 검토`}
      closeLabel="품질 검토 패널 닫기"
      onClose={onClose}
      footer={
        <div className="shrink-0">
          {needsProfiling
            ? profilingAction
            : !readOnly && (
                <ReviewPanelActions
                  formId={formId}
                  registered={registered}
                  editing={editing}
                  pending={pending}
                  onEdit={startEdit}
                  onCancel={cancel}
                  disabled={stale || disabled}
                  message={
                    stale ? '변경한 조건으로 프로파일링을 다시 실행해 주세요.' : validationError
                  }
                  label="품질 검토 작업"
                />
              )}
        </div>
      }
    >
      <MissionQualityAssessment
        storageKey={storageKey}
        result={result}
        stale={stale}
        readOnly={readOnly || disabled || mode === 'view'}
        formId={formId}
        onRegistered={finishRegistration}
        onEdit={startEdit}
        onValidationError={setValidationError}
      />
    </ReviewPanel>
  );
}
