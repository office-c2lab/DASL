import { useId, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import ReviewPanelActions from '../../../../components/review/ReviewPanelActions';
import { getReviewMode } from '../../../../components/review/reviewUiState';
import ReviewPanel from '../../../../layout/ReviewPanel';

export default function PracticeFeedbackPanel({ inspection, panelId, onClose }) {
  const { row } = inspection;
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const draft = useMissionAssignmentsStore(state => state.data.practiceReviewDrafts?.[row.id]);
  const saveFeedback = useMissionAssignmentsStore(state => state.saveFeedback);
  const saveDraft = useMissionAssignmentsStore(state => state.saveFeedbackDraft);
  const formId = useId();
  const [editing, setEditing] = useState(false);
  const [expectedSubmittedAt, setExpectedSubmittedAt] = useState(row.submittedAt);
  const [content, setContent] = useState(
    draft?.professorAccount === account && draft.submittedAt === row.submittedAt
      ? draft.content
      : (row.feedback ?? '')
  );
  const [message, setMessage] = useState('');
  const registered = Boolean(row.feedback);
  const canWrite = role === 'professor' && row.mission.ownerAccount === account;
  const submitted = ['submitted', 'reviewed'].includes(row.status) && Boolean(row.submittedAt);
  const mode = getReviewMode({ registered, editing });
  const readOnly = !canWrite || mode === 'view';
  function cancel() {
    setContent(row.feedback ?? '');
    saveDraft(row.student.id, row.mission.id, row.feedback ?? '', row.submittedAt);
    setExpectedSubmittedAt(row.submittedAt);
    setEditing(false);
    setMessage('');
  }
  function submit(event) {
    event.preventDefault();
    try {
      saveFeedback(row.student.id, row.mission.id, content, expectedSubmittedAt);
      setEditing(false);
      setMessage('');
      toast.success('검토 및 피드백을 저장했습니다.');
    } catch (error) {
      setMessage(error.message);
    }
  }
  const actions = canWrite ? (
    <ReviewPanelActions
      compact
      formId={formId}
      registered={registered}
      editing={editing}
      pending={Boolean(content)}
      onEdit={() => {
        setEditing(true);
        setExpectedSubmittedAt(row.submittedAt);
        setMessage('');
      }}
      onCancel={cancel}
      disabled={!submitted}
      message={
        message ||
        (!submitted ? '학생이 실습 결과를 제출한 후 검토 의견을 등록할 수 있습니다.' : '')
      }
      label="검토 및 피드백 작업"
    />
  ) : null;
  return (
    <ReviewPanel
      placement="viewport"
      id={panelId}
      title="검토 및 피드백"
      description={`${row.student.name} · ${row.mission.title}`}
      onClose={onClose}
      footer={actions}
    >
      <dl className="mb-6 space-y-3 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">검토 상태</dt>
          <dd className="font-medium text-primary">{registered ? '검토 완료' : '검토 대기'}</dd>
        </div>
        {row.reviewedAt && (
          <div className="flex justify-between gap-3">
            <dt className="shrink-0 text-muted">검토 일시</dt>
            <dd>{new Date(row.reviewedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</dd>
          </div>
        )}
      </dl>
      <form id={formId} onSubmit={submit} className="space-y-3">
        <label htmlFor={`${formId}-content`} className="block text-sm font-semibold">
          교수자 검토 의견
        </label>
        {readOnly ? (
          <p className="min-h-40 whitespace-pre-wrap rounded-xl bg-background p-4 text-sm leading-7">
            {row.feedback || '등록된 검토 및 피드백이 없습니다.'}
          </p>
        ) : (
          <>
            <textarea
              id={`${formId}-content`}
              value={content}
              onChange={event => {
                setContent(event.target.value);
                try {
                  saveDraft(
                    row.student.id,
                    row.mission.id,
                    event.target.value,
                    expectedSubmittedAt
                  );
                } catch (error) {
                  setMessage(error.message);
                  return;
                }
                setMessage('');
              }}
              rows={8}
              aria-required="true"
              placeholder="실습 결과에 대한 검토 의견과 보완할 내용을 작성해 주세요."
              className="w-full resize-y rounded-xl border border-border bg-surface p-4 text-sm leading-7 text-text placeholder:text-disabled focus:border-primary focus:outline-none"
            />
            <p className="text-xs text-muted">
              작성 중인 내용은 등록된 피드백과 별도로 보관됩니다.
            </p>
          </>
        )}
      </form>
    </ReviewPanel>
  );
}
