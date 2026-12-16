import { ArrowLeft } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import useStudentResults from '../../../hooks/useStudentResults';
import { getStudentResultRoundsPath } from '../../../routes/studentResultNavigation';
import { getStudentRoundResult } from './studentResultRounds';
import MissionSubmissionResult from '../missions/submission/MissionSubmissionResult';
import MissionSubmissionFeedback from '../missions/submission/MissionSubmissionFeedback';
import { getSubmissionReviewState } from '../missions/submission/missionSubmission';

export default function StudentResultDetailPage() {
  const { missionId, roundNumber } = useParams();
  const source = useStudentResults();
  const detail = getStudentRoundResult({ ...source, missionId, roundNumber });
  const [params, setParams] = useSearchParams();
  const tab = params.get('view') === 'feedback' ? 'feedback' : 'result';
  const showResult = () => setParams({}, { replace: true });
  const back = (
    <Link
      to={getStudentResultRoundsPath(missionId)}
      aria-label="회차 선택으로 돌아가기"
      className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
    >
      <ArrowLeft size={20} aria-hidden="true" />
    </Link>
  );
  if (!detail)
    return (
      <section className="space-y-5">
        {back}
        <p
          role="status"
          className="rounded-xl border border-border bg-surface p-8 text-sm text-muted"
        >
          해당 제출 기록을 찾을 수 없습니다.
        </p>
      </section>
    );
  const { mission, submission, feedback } = detail;
  return (
    <section
      aria-label="회차별 실습 결과"
      className="flex h-[calc(100dvh-3rem)] min-h-[28rem] flex-col gap-4 sm:h-[calc(100dvh-5rem)]"
    >
      <header className="flex shrink-0 items-start gap-3 border-b border-border pb-6">
        {back}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 pt-1">
          <h1 className="min-w-0 break-words text-xl font-semibold text-text">{mission.title}</h1>
          <span className="rounded-full bg-soft-blue px-3 py-1 text-sm font-semibold text-primary">
            {mission.roundNumber}회차
          </span>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface px-4 pb-4 sm:px-5 sm:pb-5">
        <nav aria-label="실습 결과 조회" className="flex shrink-0 gap-6 border-b border-border">
          {[
            ['result', '제출 결과'],
            ['feedback', '교수자 피드백'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() =>
                setParams(value === 'feedback' ? { view: value } : {}, { replace: true })
              }
              className={`min-h-12 cursor-pointer border-b-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
            >
              {label}
            </button>
          ))}
        </nav>
        {!submission ? (
          <p role="status" className="py-12 text-center text-sm text-muted">
            이 제출 기록에 저장된 결과물이 없습니다.
          </p>
        ) : tab === 'result' ? (
          <MissionSubmissionResult
            key={`${missionId}:${roundNumber}`}
            mission={mission}
            submission={submission}
          />
        ) : (
          <MissionSubmissionFeedback
            submission={submission}
            feedback={feedback}
            professorName={mission.professor}
            reviewState={getSubmissionReviewState(submission, feedback)}
            onViewResult={showResult}
          />
        )}
      </div>
    </section>
  );
}
