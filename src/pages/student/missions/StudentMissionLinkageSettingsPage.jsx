import { Link2 } from 'lucide-react';
import { Navigate, useParams } from 'react-router-dom';
import useMissionLinkageAccess from '../../../hooks/useMissionLinkageAccess';
import StudentMissionActionBar from '../../../layout/StudentMissionActionBar';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';

export default function StudentMissionLinkageSettingsPage() {
  const { missionId } = useParams();
  const { selected, canConfigure } = useMissionLinkageAccess(missionId);
  if (!canConfigure)
    return <Navigate to={getStudentMissionDestination(missionId, 'linkage').to} replace />;
  return (
    <section
      aria-label="연계 설정"
      className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col gap-4 sm:h-[calc(100dvh-7.25rem)]"
    >
      <h1 className="text-base font-semibold text-text">연계 설정</h1>
      <section
        aria-label="선택한 연계 데이터셋"
        className="max-h-40 shrink-0 overflow-y-auto rounded-2xl border border-border bg-surface p-5"
      >
        <ul className="space-y-2 text-sm text-text">
          {selected.map(dataset => (
            <li key={dataset.id}>{dataset.name}</li>
          ))}
        </ul>
      </section>
      <div
        role="status"
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-auto rounded-2xl border border-border bg-surface p-5 text-center text-sm text-muted"
      >
        <Link2 size={28} className="shrink-0 text-disabled" aria-hidden="true" />
        <p>연계 조건 설정 화면은 준비 중입니다.</p>
      </div>
      <StudentMissionActionBar
        missionId={missionId}
        current="linkageSettings"
        previous="linkage"
        reserveClassName="h-0"
      />
    </section>
  );
}
