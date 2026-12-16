import { useId } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import ReviewTriggerButton from '../../../../components/review/ReviewTriggerButton';
import { getProfessorSubmissionStudentsPath } from '../../../../routes/professorPracticeNavigation';
import MissionSubmissionResult from '../../../student/missions/submission/MissionSubmissionResult';
import { formatSubmissionDate } from '../../../student/missions/submission/missionSubmission';
import {
  getProfessorSubmissionDetail,
  getSubmissionReviewStatus,
  practiceReviewStatuses,
} from './practiceSubmissions';
import PracticeFeedbackPanel from './PracticeFeedbackPanel';

export default function PracticeSubmissionDetailPage() {
  const { studentId, missionId } = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const panelId = useId();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const detail = getProfessorSubmissionDetail(data, { role, account }, studentId, missionId, {
    submissions,
    roundNumber: Number(searchParams.get('round')) || undefined,
  });
  const panelOpen = searchParams.get('review') !== 'closed';
  function setPanelOpen(open) {
    const next = new URLSearchParams(searchParams);
    next.set('review', open ? 'open' : 'closed');
    setSearchParams(next, { replace: true, state: location.state });
  }
  if (!detail)
    return (
      <section className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted">제출 결과를 찾을 수 없거나 조회 권한이 없습니다.</p>
        <Link
          to={getProfessorSubmissionStudentsPath(missionId)}
          state={location.state}
          className={secondaryButtonClass}
        >
          제출한 학생 목록
        </Link>
      </section>
    );
  const { row, submission, legacyResult } = detail;
  const reviewed = getSubmissionReviewStatus(row) === 'reviewed';
  const reviewStatus = practiceReviewStatuses[reviewed ? 'reviewed' : 'pending'];
  const draft = data.practiceReviewDrafts?.[row.id];
  const pending =
    draft?.professorAccount === account &&
    draft.submittedAt === row.submittedAt &&
    Boolean(draft.content?.trim());
  const feedbackTrigger = (
    <ReviewTriggerButton
      panelId={panelId}
      expanded={panelOpen}
      completed={reviewed}
      started={pending}
      initialLabel="교수자 피드백 작성"
      onClick={() => setPanelOpen(!panelOpen)}
    />
  );
  return (
    <section
      aria-label="학생 제출 결과 상세"
      className="flex h-[calc(100dvh-2.5rem)] min-h-0 min-w-0 flex-col gap-5 sm:h-[calc(100dvh-3.5rem)]"
    >
      <div
        className={`grid min-h-0 min-w-0 flex-1 gap-5 ${panelOpen ? 'xl:grid-cols-[minmax(0,1fr)_22rem]' : ''}`}
      >
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface px-5 pb-5 sm:px-7 sm:pb-6">
          <header className="flex shrink-0 items-start gap-3 border-b border-border py-5">
            <Link
              to={getProfessorSubmissionStudentsPath(missionId)}
              state={location.state}
              aria-label="제출한 학생 목록으로 돌아가기"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ArrowLeft size={20} aria-hidden="true" />
            </Link>
            <div className="min-w-0 flex-1 space-y-2 pt-1">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                <h1 className="min-w-0 text-lg font-semibold leading-7 break-words text-text">
                  {submission?.artifacts?.mission.title ?? row.mission.title}
                </h1>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5 ${reviewStatus.className} ${reviewed ? 'bg-success/10' : 'bg-warning/10'}`}
                >
                  {reviewStatus.label}
                </span>
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <span className="font-medium text-text">
                  {submission?.artifacts?.student.name ?? row.student.name}
                </span>
                <span className="text-xs text-muted">{row.roundNumber}회차</span>
                <span>
                  <time dateTime={row.submittedAt}>{formatSubmissionDate(row.submittedAt)}</time>{' '}
                  제출
                </span>
              </p>
            </div>
            <div className="shrink-0">{feedbackTrigger}</div>
          </header>
          {submission ? (
            <MissionSubmissionResult
              key={`${row.id}:${row.submittedAt}`}
              mission={row.mission}
              submission={submission}
              showSubmittedAt={false}
            />
          ) : (
            <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain py-5">
              <p className="rounded-lg bg-background p-4 text-sm leading-6 text-muted">
                이전 제출에는 통합 결과물이 저장되지 않았습니다. 저장된 제출 내용만 표시합니다.
              </p>
              {legacyResult?.report && (
                <section className="space-y-3">
                  <h2 className="text-base font-semibold text-text">제출 보고서</h2>
                  <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-text">
                    {legacyResult.report}
                  </p>
                </section>
              )}
            </div>
          )}
        </div>
        {panelOpen && (
          <PracticeFeedbackPanel
            key={`${row.id}:${row.submittedAt}`}
            inspection={{ row }}
            panelId={panelId}
            placement="responsive"
            onClose={() => setPanelOpen(false)}
          />
        )}
      </div>
    </section>
  );
}
