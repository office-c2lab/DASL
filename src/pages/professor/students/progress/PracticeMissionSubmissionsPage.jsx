import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { professorPracticeResultsPath } from '../../../../routes/professorPracticeNavigation';
import { getProfessorSubmissionRows, getProfessorSubmissionMissions } from './practiceSubmissions';
import PracticeSubmissionList from './PracticeSubmissionList';

export default function PracticeMissionSubmissionsPage() {
  const { missionId } = useParams();
  const location = useLocation();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const actor = { role, account };
  const rows = getProfessorSubmissionRows(data, actor, { submissions });
  const mission = getProfessorSubmissionMissions(data, actor, rows).find(
    item => item.id === missionId
  );
  return (
    <section aria-label="미션별 제출한 학생" className="space-y-6">
      <header className="flex items-start gap-3 border-b border-border pb-6">
        <Link
          to={professorPracticeResultsPath}
          state={location.state}
          aria-label="미션 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 className="min-w-0 flex-1 pt-1 break-words text-xl font-semibold text-text">
          {mission?.title ?? '제출한 학생'}
        </h1>
      </header>
      {mission ? (
        <PracticeSubmissionList
          key={missionId}
          missionId={missionId}
          submissions={rows.filter(row => row.mission.id === missionId)}
          active
        />
      ) : (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface p-8 text-sm text-muted"
        >
          미션을 찾을 수 없거나 조회 권한이 없습니다.
        </p>
      )}
    </section>
  );
}
