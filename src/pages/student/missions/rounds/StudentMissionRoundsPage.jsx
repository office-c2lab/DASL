import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  LockKeyhole,
  MessageCircle,
  Plus,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import useStudentMissions from '../../../../hooks/useStudentMissions';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';
import {
  getStudentMissionDestination,
  getStudentMissionRoundPath,
} from '../../../../routes/studentMissionNavigation';
import {
  savePracticeBeforeNavigation,
  startNewStudentPracticeRound,
} from '../../../../services/studentPracticeCheckpoint';
import { getPracticeRoundState, getCurrentRoundSubmission } from './missionRounds';
import { getSavedPracticeFeedback } from '../../../professor/students/progress/practiceFeedback';
import MissionRoundsHeader from './MissionRoundsHeader';
import { useStudentRoundSelectionStore } from '../../../../stores/useStudentRoundSelectionStore';

function roundDate(value) {
  if (!value || Number.isNaN(Date.parse(value))) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date(value))
    .replaceAll('-', '.');
}

export default function StudentMissionRoundsPage() {
  const { missionId } = useParams();
  const navigate = useNavigate();
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const data = useMissionAssignmentsStore(state => state.data);
  const submissionState = useStudentSubmissionStore();
  const selectRound = useStudentRoundSelectionStore(state => state.selectRound);
  const missions = useStudentMissions();
  const mission = missions.find(item => item.id === missionId);
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);
  if (!mission)
    return (
      <p className="py-12 text-center text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
    );
  const key = JSON.stringify([studentId, missionId]);
  const round = getPracticeRoundState(data, studentId, missionId);
  const submission = getCurrentRoundSubmission(data, studentId, missionId, { submissionState });
  const pending = Boolean(submissionState.edits[key] || submissionState.revisions[key]);
  const canStart = Boolean(submission) && !pending && !starting;
  const completed = Boolean(submission);
  const destination = mission.resumeDestination ?? 'dataset';
  const target =
    completed && !pending
      ? getStudentMissionDestination(missionId, 'overview').to
      : getStudentMissionDestination(missionId, pending ? 'submission' : destination).to;
  const reason = pending
    ? '수정 중인 결과물을 제출하거나 수정을 취소한 후 시작할 수 있습니다.'
    : '진행 중인 회차를 제출한 후 시작할 수 있습니다.';
  function startRound() {
    if (!canStart || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    try {
      startNewStudentPracticeRound(missionId, round.currentNumber);
      navigate(getStudentMissionDestination(missionId, 'dataset').to);
      toast.success(`${round.currentNumber + 1}회차 실습을 시작합니다.`);
    } catch (error) {
      toast.error(error.message || '새 회차를 시작하지 못했습니다.');
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }
  return (
    <section aria-labelledby="mission-rounds-title" className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 id="mission-rounds-title" className="text-xl font-semibold text-text">
          실습 회차
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          반복 실습을 통해 분석 결과를 개선하고 실습 기록을 확인하세요.
        </p>
      </div>
      <button
        type="button"
        onClick={startRound}
        disabled={!canStart}
        title={!canStart ? reason : undefined}
        className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left text-primary hover:border-primary hover:bg-soft-blue disabled:cursor-not-allowed disabled:text-disabled disabled:hover:border-border disabled:hover:bg-surface"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-soft-blue">
          <Plus size={20} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">
            {starting ? '새 회차 준비 중' : '새 회차 시작'}
          </span>
          <span className="mt-1 block text-xs leading-5 text-muted">
            {canStart
              ? `${round.currentNumber + 1}회차를 새로운 데이터 선택부터 시작합니다.`
              : reason}
          </span>
        </span>
        {!canStart && <LockKeyhole size={16} className="shrink-0" aria-hidden="true" />}
      </button>
      <section aria-label="현재 실습" className="space-y-3">
        <h3 className="text-sm font-medium text-text">
          {completed ? '현재 회차 제출 결과' : '진행 중인 실습'}
        </h3>
        <article className="space-y-4 rounded-xl border border-primary bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-text">{round.currentNumber}회차</h4>
              <span className="rounded-full bg-soft-blue px-2 py-0.5 text-xs font-medium text-primary">
                {pending
                  ? '수정 중'
                  : completed
                    ? '제출 완료'
                    : mission.status === 'notStarted'
                      ? '미진행'
                      : '진행 중'}
              </span>
            </div>
            <span className="text-xs text-muted tabular-nums">
              {roundDate(submission?.submittedAt ?? round.startedAt)}
            </span>
          </div>
          <p className="text-sm leading-6 text-muted">
            {pending
              ? reason
              : completed
                ? '제출한 실습 결과를 확인하거나 새 회차를 시작할 수 있습니다.'
                : mission.status === 'notStarted'
                  ? '데이터를 선택하고 실습을 시작해 보세요.'
                  : `${getStudentMissionDestination(missionId, destination).label} 단계에서 실습을 진행하고 있습니다.`}
          </p>
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-40 flex-1">
              <p className="mb-2 flex justify-between gap-3 text-xs text-muted">
                <span>실습 진행률</span>
                <span className="tabular-nums">
                  {mission.completedSteps} / {mission.totalSteps}단계
                </span>
              </p>
              <div
                role="progressbar"
                aria-label="현재 회차 실습 진행률"
                aria-valuemin={0}
                aria-valuemax={mission.totalSteps}
                aria-valuenow={mission.completedSteps}
                className="h-1.5 overflow-hidden rounded-full bg-border"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${Math.min(100, (mission.completedSteps / mission.totalSteps) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <Link
              to={target}
              onClick={event => {
                selectRound(studentId, missionId, round.currentNumber);
                savePracticeBeforeNavigation(event, missionId, 'rounds');
              }}
              className={`${primaryButtonClass} gap-2`}
            >
              {pending
                ? '수정 이어서 작성'
                : completed
                  ? '실습 내용 확인'
                  : mission.status === 'notStarted'
                    ? '실습 시작'
                    : '이어서 실습'}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </article>
      </section>
      <section aria-label="이전 실습 기록" className="space-y-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <h3 className="font-medium text-text">
            이전 실습 기록 <span className="text-muted">{round.history.length}개</span>
          </h3>
          <span className="text-xs text-muted">최신순</span>
        </div>
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {round.history.map(item => {
            const review =
              getSavedPracticeFeedback(data, studentId, missionId, item.submittedAt) ?? item.review;
            return (
              <Link
                key={item.number}
                to={getStudentMissionRoundPath(missionId, item.number)}
                className="block space-y-3 px-5 py-4 hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-text">{item.number}회차</span>
                    <span className="text-xs text-muted">제출 완료</span>
                  </p>
                  <time dateTime={item.submittedAt} className="text-xs text-muted tabular-nums">
                    {roundDate(item.submittedAt)}
                  </time>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm text-muted">
                  <span className="break-words">{item.submission.title || item.mission.title}</span>
                  <ChevronRight size={16} className="shrink-0" aria-hidden="true" />
                </div>
                {review?.content?.trim() && (
                  <p className="flex items-center gap-1.5 text-xs text-primary">
                    <MessageCircle size={14} aria-hidden="true" />
                    교수자 피드백 있음
                  </p>
                )}
              </Link>
            );
          })}
          {!round.history.length && (
            <div className="flex flex-col items-center gap-3 px-5 py-10 text-sm text-muted">
              <ClipboardList size={24} className="text-disabled" aria-hidden="true" />
              <p>이전 실습 기록이 없습니다.</p>
            </div>
          )}
        </div>
        <p className="pt-2 text-center text-xs leading-5 text-muted">
          이전 회차의 실습 결과는 제출 당시의 상태로 보존됩니다.
        </p>
      </section>
    </section>
  );
}
