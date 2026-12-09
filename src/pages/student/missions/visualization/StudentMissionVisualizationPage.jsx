import { Link, useParams } from 'react-router-dom';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import useMissionVisualizationAccess from '../../../../hooks/useMissionVisualizationAccess';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import MissionAnalysisChart from '../analysis/MissionAnalysisChart';
import MissionAnalysisSourceInfo from '../analysis/MissionAnalysisSourceInfo';

export default function StudentMissionVisualizationPage() {
  const { missionId } = useParams();
  const access = useMissionVisualizationAccess(missionId);
  return (
    <section
      aria-label="시각화 및 대시보드"
      className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]"
    >
      <div className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <h1 className="shrink-0 text-base font-semibold text-text">시각화 및 대시보드</h1>
        {access.run ? (
          <>
            <p className="shrink-0 text-sm text-text">{access.run.targetName} · 확정된 분석 결과</p>
            <MissionAnalysisSourceInfo run={access.run} />
            <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
              <MissionAnalysisChart key={access.run.id} run={access.run} />
            </div>
          </>
        ) : (
          <div
            role="status"
            className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center text-sm text-muted"
          >
            <p>{access.reason}</p>
            <Link
              to={getStudentMissionDestination(missionId, 'analysis').to}
              className={secondaryButtonClass}
            >
              데이터 분석
            </Link>
          </div>
        )}
      </div>
      <StudentMissionActionBar
        missionId={missionId}
        current="visualization"
        previous="analysis"
        reserveClassName="h-0"
      />
    </section>
  );
}
