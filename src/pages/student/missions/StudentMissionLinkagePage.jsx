import { Link2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import useMissionLinkageAccess from '../../../hooks/useMissionLinkageAccess';
import StudentMissionActionBar from '../../../layout/StudentMissionActionBar';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { studentMissions } from './studentMissionData';

export default function StudentMissionLinkagePage() {
  const { missionId } = useParams();
  const mission = studentMissions.find(item => item.id === missionId);
  const access = useMissionLinkageAccess(missionId);
  if (!mission)
    return (
      <section className="rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={`${secondaryButtonClass} mt-4`}>
          실습 미션 목록
        </Link>
      </section>
    );
  const previous = getStudentMissionDestination(mission.id, 'preprocessing');
  return (
    <section
      aria-label="데이터 연계"
      className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]"
    >
      <h1 className="sr-only">데이터 연계</h1>
      <div
        role="status"
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-auto rounded-2xl border border-border bg-surface p-5 text-center"
      >
        <Link2 size={28} className="shrink-0 text-disabled" aria-hidden="true" />
        <p className="text-sm text-muted">
          {access.allowed ? '데이터 연계 화면은 준비 중입니다.' : access.reason}
        </p>
        {!access.allowed && (
          <Link to={previous.to} className={secondaryButtonClass}>
            {previous.label}
          </Link>
        )}
      </div>
      <StudentMissionActionBar
        missionId={mission.id}
        current="linkage"
        previous="preprocessing"
        reserveClassName="h-0"
      />
    </section>
  );
}
