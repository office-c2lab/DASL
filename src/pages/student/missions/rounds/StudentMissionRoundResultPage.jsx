import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import MissionSubmissionResult from '../submission/MissionSubmissionResult';
import MissionSubmissionFeedback from '../submission/MissionSubmissionFeedback';
import { getSubmissionReviewState } from '../submission/missionSubmission';
import { getSavedPracticeFeedback } from '../../../professor/students/progress/practiceFeedback';
import { getPracticeRoundState, getCurrentRoundSubmission } from './missionRounds';

export default function StudentMissionRoundResultPage() {
  const { missionId, roundNumber } = useParams();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('view') === 'feedback' ? 'feedback' : 'result');
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const data = useMissionAssignmentsStore(state => state.data);
  const submissionState = useStudentSubmissionStore();
  const currentMission = useStudentMissionDefinition(missionId);
  const round = getPracticeRoundState(data, studentId, missionId);
  const number = Number(roundNumber);
  const archive = round.history.find(item => item.number === number);
  const submission =
    archive?.submission ??
    (number === round.currentNumber
      ? getCurrentRoundSubmission(data, studentId, missionId, { submissionState })
      : null);
  const mission = archive?.mission ?? currentMission;
  const feedback = submission
    ? (getSavedPracticeFeedback(data, studentId, missionId, submission.submittedAt) ??
      archive?.review)
    : null;
  const professorName =
    data.users.find(
      user => user.role === 'professor' && user.username === feedback?.professorAccount
    )?.name ?? mission?.professor;
  return (
    <section aria-label="실습 회차 제출 결과" className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">
            {Number.isSafeInteger(number) && number > 0
              ? `${number}회차 제출 결과`
              : '실습 회차 제출 결과'}
          </h1>
          <p className="mt-2 text-sm text-muted">{mission?.title}</p>
        </div>
        <Link
          to={getStudentMissionDestination(missionId, 'rounds').to}
          className={secondaryButtonClass}
        >
          실습 회차
        </Link>
      </header>
      {!submission || !mission ? (
        <p className="rounded-xl border border-border bg-surface py-16 text-center text-sm text-muted">
          해당 회차의 제출 결과를 찾을 수 없습니다.
        </p>
      ) : (
        <div className="flex h-[calc(100dvh-14rem)] min-h-96 flex-col overflow-hidden rounded-xl border border-border bg-surface px-4 sm:px-5">
          <nav
            aria-label="회차 제출 결과 메뉴"
            className="flex shrink-0 gap-5 border-b border-border"
          >
            {[
              ['result', '제출 결과'],
              ['feedback', '교수자 피드백'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
                className={`min-h-11 cursor-pointer border-b-2 text-sm ${tab === value ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted hover:text-primary'}`}
              >
                {label}
              </button>
            ))}
          </nav>
          {tab === 'result' ? (
            <MissionSubmissionResult
              key={submission.id}
              mission={mission}
              submission={submission}
            />
          ) : (
            <MissionSubmissionFeedback
              submission={submission}
              feedback={feedback}
              professorName={professorName}
              reviewState={getSubmissionReviewState(submission, feedback)}
              onViewResult={() => setTab('result')}
            />
          )}
        </div>
      )}
    </section>
  );
}
