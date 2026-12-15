import { UserRound } from 'lucide-react';
import MissionSubmissionEmptyState from './MissionSubmissionEmptyState';
import { formatSubmissionDate } from './missionSubmission';

export default function MissionSubmissionFeedback({
  submission,
  feedback,
  professorName,
  reviewState,
  onViewResult,
}) {
  if (!submission) return <MissionSubmissionEmptyState />;
  if (reviewState.id !== 'reviewed') return <MissionSubmissionEmptyState pending />;
  return (
    <section aria-label="교수자 검토 의견" className="flex min-h-0 flex-1 flex-col pt-6">
      <header className="flex shrink-0 items-center gap-3 border-b border-border pb-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft-blue text-primary">
          <UserRound size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold leading-6 text-text">{professorName}</h2>
          <p className="mt-1 text-xs text-muted">
            <time dateTime={feedback.reviewedAt}>{formatSubmissionDate(feedback.reviewedAt)}</time>{' '}
            검토
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-soft-blue px-2.5 py-1 text-xs font-medium text-primary">
          검토 완료
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-7">
        <h3 className="mb-3 text-base font-semibold leading-6 text-text">검토 의견</h3>
        <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-text">
          {feedback.content}
        </p>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-xs">
        <p className="text-muted">
          {formatSubmissionDate(submission.submittedAt)} 제출 결과에 대한 피드백
        </p>
        <button
          type="button"
          onClick={onViewResult}
          className="cursor-pointer rounded-sm text-primary hover:text-deep-blue focus-visible:outline-2 focus-visible:outline-primary"
        >
          제출 결과 보기
        </button>
      </footer>
    </section>
  );
}
