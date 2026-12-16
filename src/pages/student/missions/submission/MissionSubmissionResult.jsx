import { useId, useState } from 'react';
import MissionSubmissionEmptyState from './MissionSubmissionEmptyState';
import { formatSubmissionDate } from './missionSubmission';
import { submissionArtifactSections } from './submissionArtifacts';
import SubmissionArtifactContent from './SubmissionArtifactContent';

const menuLabels = {
  quality: '품질 및 보안 판단',
  execution: '분석 수행 내역',
  dashboard: '분석 대시보드',
  report: '최종 분석 보고서',
};

export default function MissionSubmissionResult({
  mission,
  submission,
  showSubmittedAt = true,
  headerActions,
}) {
  const [section, setSection] = useState('quality');
  const id = useId();
  if (!submission) return <MissionSubmissionEmptyState />;
  function moveTab(event, index) {
    const length = submissionArtifactSections.length;
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % length
        : event.key === 'ArrowLeft'
          ? (index - 1 + length) % length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    const target = submissionArtifactSections[next].id;
    setSection(target);
    document.getElementById(`${id}-${target}`)?.focus();
  }
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header
        className={`flex shrink-0 items-center justify-between gap-x-5 gap-y-3 border-b border-border py-4 ${headerActions ? '' : 'flex-wrap'}`}
      >
        <nav
          aria-label="제출 결과물"
          role="tablist"
          className={`flex min-w-0 max-w-full gap-2 overflow-x-auto whitespace-nowrap ${headerActions ? 'flex-1' : ''}`}
        >
          {submissionArtifactSections.map((item, index) => (
            <button
              key={item.id}
              id={`${id}-${item.id}`}
              type="button"
              role="tab"
              aria-selected={section === item.id}
              aria-controls={`${id}-content`}
              tabIndex={section === item.id ? 0 : -1}
              onKeyDown={event => moveTab(event, index)}
              onClick={() => setSection(item.id)}
              className={`min-h-8 shrink-0 cursor-pointer rounded-lg px-3 text-xs focus-visible:outline-2 focus-visible:outline-primary ${section === item.id ? 'bg-soft-blue font-medium text-primary' : 'text-muted hover:bg-background'}`}
            >
              {menuLabels[item.id]}
            </button>
          ))}
        </nav>
        {showSubmittedAt && (
          <p className="flex shrink-0 items-center gap-2 text-xs text-muted">
            <span className="text-disabled">제출 일시</span>
            <time dateTime={submission.submittedAt} className="font-medium tabular-nums">
              {formatSubmissionDate(submission.submittedAt)}
            </time>
          </p>
        )}
        {headerActions && <div className="ml-auto shrink-0">{headerActions}</div>}
      </header>
      <div
        key={`${submission.id}:${section}`}
        id={`${id}-content`}
        role="tabpanel"
        aria-labelledby={`${id}-${section}`}
        tabIndex={0}
        className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-8 pb-10 [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-primary sm:px-4"
      >
        <SubmissionArtifactContent section={section} submission={submission} mission={mission} />
      </div>
    </div>
  );
}
