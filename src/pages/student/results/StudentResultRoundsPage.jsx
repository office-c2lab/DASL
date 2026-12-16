import { ArrowLeft, ChevronRight, ClipboardList } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import useStudentResults from '../../../hooks/useStudentResults';
import { getStudentResultMissions } from './studentResults';
import {
  getStudentResultDetailPath,
  studentResultsPath,
} from '../../../routes/studentResultNavigation';
import { formatSubmissionDate } from '../missions/submission/missionSubmission';

export default function StudentResultRoundsPage() {
  const { missionId } = useParams();
  const { records } = useStudentResults();
  const mission = getStudentResultMissions(records).find(item => item.id === missionId);
  return (
    <section aria-label="실습 결과 회차 선택" className="space-y-6">
      <header className="flex items-start gap-3 border-b border-border pb-6">
        <Link
          to={studentResultsPath}
          aria-label="나의 실습 결과 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 className="min-w-0 flex-1 pt-1 break-words text-xl font-semibold text-text">
          {mission?.title ?? '실습 결과'}
        </h1>
      </header>
      {mission ? (
        <ol className="space-y-3 overflow-x-auto">
          {mission.rounds.map(round => (
            <li key={round.roundNumber}>
              <Link
                to={getStudentResultDetailPath(missionId, round.roundNumber)}
                aria-label={`${round.roundNumber}회차 실습 결과 보기`}
                className="flex min-w-max items-center gap-4 rounded-xl border border-border bg-surface p-4 whitespace-nowrap hover:border-light-blue hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary sm:p-5"
              >
                <div className="flex flex-1 items-center gap-4 sm:gap-6">
                  <div className="flex items-center gap-3">
                    <h2 className="text-base font-semibold text-text">{round.roundNumber}회차</h2>
                    <p className="text-xs text-muted">
                      제출 일시 · {formatSubmissionDate(round.submittedAt)}
                    </p>
                  </div>
                  {round.feedback?.content?.trim() && (
                    <p className="text-xs text-primary">교수자 피드백 있음</p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-surface ${round.status === 'reviewed' ? 'bg-deep-blue' : 'bg-primary'}`}
                >
                  {round.status === 'reviewed' ? '검토 완료' : '제출 완료'}
                </span>
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div
          role="status"
          className="rounded-xl border border-border bg-surface p-12 text-center text-sm text-muted"
        >
          <ClipboardList size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
          제출한 실습 결과가 없습니다.
        </div>
      )}
    </section>
  );
}
