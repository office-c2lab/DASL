import { useState } from 'react';
import MissionSubmissionEmptyState from './MissionSubmissionEmptyState';
import { formatSubmissionDate } from './missionSubmission';
import { submissionArtifactSections } from './submissionArtifacts';
import SubmissionArtifactContent from './SubmissionArtifactContent';
import SubmissionArtifactIcon from './SubmissionArtifactIcon';

const menuLabels = {
  quality: '품질 및 보안성 판단',
  execution: '분석 수행 내역',
  dashboard: '분석 대시보드',
  report: '최종 분석 보고서',
};

export default function MissionSubmissionResult({ mission, submission }) {
  const [section, setSection] = useState('quality');
  if (!submission) return <MissionSubmissionEmptyState />;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border py-3">
        <p className="text-xs text-muted">
          <time dateTime={submission.submittedAt}>
            {formatSubmissionDate(submission.submittedAt)}
          </time>{' '}
          제출
        </p>
      </header>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
        <aside
          aria-label="제출 결과물 메뉴"
          className="shrink-0 border-b border-border py-4 md:w-52 md:border-r md:border-b-0 md:pr-3"
        >
          <h3 className="mb-3 px-3 text-xs font-normal text-muted">제출 결과물</h3>
          <nav className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
            {submissionArtifactSections.map(item => (
              <button
                key={item.id}
                type="button"
                aria-pressed={section === item.id}
                onClick={() => setSection(item.id)}
                className={`flex min-h-12 min-w-40 shrink-0 cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-primary md:min-w-0 ${section === item.id ? 'bg-soft-blue font-semibold text-primary' : 'font-normal text-muted hover:bg-background hover:text-text'}`}
              >
                <SubmissionArtifactIcon section={item.id} size={16} className="shrink-0" />
                <span>{menuLabels[item.id]}</span>
              </button>
            ))}
          </nav>
        </aside>
        <div
          key={`${submission.id}:${section}`}
          tabIndex={0}
          aria-label="제출 결과물 내용"
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain py-5 md:pl-5"
        >
          <SubmissionArtifactContent section={section} submission={submission} mission={mission} />
        </div>
      </div>
    </div>
  );
}
