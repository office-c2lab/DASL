import { useId, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import ReviewPanelActions from '../../../../components/review/ReviewPanelActions';
import { getReviewMode } from '../../../../components/review/reviewUiState';
import ReviewPanel from '../../../../layout/ReviewPanel';

export default function PracticeFeedbackPanel({
  inspection,
  panelId,
  onClose,
  placement = 'viewport',
}) {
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
  const registered = Boolean(row.feedback?.trim());
  const canWrite = role === 'professor' && row.mission.ownerAccount === account;
  const submitted = ['submitted', 'reviewed'].includes(row.status) && Boolean(row.submittedAt);
  const mode = getReviewMode({ registered, editing });
  const readOnly = !canWrite || mode === 'view';
  function cancel() {
    try {
      saveDraft(row.student.id, row.mission.id, row.feedback ?? '', row.submittedAt);
      setContent(row.feedback ?? '');
      setExpectedSubmittedAt(row.submittedAt);
      setEditing(false);
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    }
  }
  function submit(event) {
    event.preventDefault();
    if (!canWrite || mode === 'view') return;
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
      kind="feedback"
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
      placement={placement}
      id={panelId}
      title="교수자 피드백"
      description="학생의 실습 결과를 검토하고 피드백을 작성합니다."
      onClose={onClose}
      footer={actions}
    >
      <form id={formId} aria-label="교수자 피드백" onSubmit={submit} className="space-y-5">
        <section
          aria-labelledby={`${formId}-checklist`}
          className="space-y-3 rounded-xl bg-background p-4"
        >
          <h3 id={`${formId}-checklist`} className="text-sm font-medium text-text">
            주요 검토 항목
          </h3>
          <ul className="list-disc space-y-2 pl-4 text-sm leading-6 text-muted marker:text-disabled">
            {[
              '데이터 품질 및 보안 판단의 적절성',
              '분석 방법 및 수행 과정의 타당성',
              '대시보드 구성 및 시각화의 적절성',
              '결과 해석 및 시사점의 구체성',
            ].map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <div className="space-y-2">
          <label htmlFor={`${formId}-content`} className="block text-sm font-medium text-text">
            검토 의견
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
                aria-describedby={`${formId}-visibility`}
                aria-required="true"
                placeholder="실습 결과의 잘된 점과 보완이 필요한 사항을 작성해 주세요."
                className="w-full resize-y rounded-xl border border-border bg-surface p-4 text-sm leading-7 text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary"
              />
            </>
          )}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs leading-5 text-muted">
            <p id={`${formId}-visibility`}>등록된 피드백은 학생에게 공개됩니다.</p>
            {!readOnly && (
              <p className="ml-auto tabular-nums">{content.length.toLocaleString('ko-KR')}자</p>
            )}
          </div>
        </div>
      </form>
    </ReviewPanel>
  );
}
