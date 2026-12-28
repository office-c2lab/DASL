import MissionSubmissionEmptyState from './MissionSubmissionEmptyState';
import { formatSubmissionDate } from './missionSubmission';
import { submissionArtifactSections } from './submissionArtifacts';
import SubmissionArtifactContent from './SubmissionArtifactContent';

// Shows every artifact in one scrolling page for previews and submitted results.
export default function MissionSubmissionResult({
  mission,
  submission,
  label = '제출 결과물',
  showSubmittedAt = true,
}) {
  if (!submission) return <MissionSubmissionEmptyState />;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {showSubmittedAt && (
        <p className="flex shrink-0 items-center justify-end gap-2 border-b border-border py-4 text-xs text-muted">
          <span className="text-disabled">제출 일시</span>
          <time dateTime={submission.submittedAt} className="font-medium tabular-nums">
            {formatSubmissionDate(submission.submittedAt)}
          </time>
        </p>
      )}
      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        className="relative min-h-0 min-w-0 flex-1 space-y-14 overflow-y-auto overscroll-contain px-2 pt-8 pb-10 [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-primary sm:px-4"
      >
        {submissionArtifactSections.map(item => (
          <SubmissionArtifactContent
            key={item.id}
            section={item.id}
            submission={submission}
            mission={mission}
          />
        ))}
      </div>
    </div>
  );
}
