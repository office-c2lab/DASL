import { Link } from 'react-router-dom';
import { primaryButtonClass } from '../../../components/buttons/buttonStyles';
import { getStudentResultRoundsPath } from '../../../routes/studentResultNavigation';
import { formatSubmissionDate } from '../missions/submission/missionSubmission';

export default function StudentResultCard({ mission }) {
  const path = getStudentResultRoundsPath(mission.id);
  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <h2 className="text-base leading-6 font-semibold text-text">
        <Link to={path} className="text-text hover:text-primary">
          {mission.title}
        </Link>
      </h2>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="shrink-0 text-muted">담당 교수자</dt>
          <dd className="text-right text-text">{mission.professor}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="shrink-0 text-muted">최근 제출</dt>
          <dd className="text-right text-text">{formatSubmissionDate(mission.submittedAt)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">제출 기록</dt>
          <dd className="text-text">{mission.roundCount}개</dd>
        </div>
      </dl>
      <div className="mt-auto pt-5">
        <div className="border-t border-border pt-4">
          <Link
            to={path}
            className={`${primaryButtonClass} w-full`}
            aria-label={`${mission.title} 회차 선택`}
          >
            회차 선택
          </Link>
        </div>
      </div>
    </article>
  );
}
