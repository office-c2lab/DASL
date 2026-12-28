import { Link, useParams } from 'react-router-dom';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import useMissionVisualizationAccess from '../../../../hooks/useMissionVisualizationAccess';
import useMissionSubmissionAccess from '../../../../hooks/useMissionSubmissionAccess';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';
import MissionDashboardEditor from './MissionDashboardEditor';
import MissionReportPanel from './MissionReportPanel';
import { getCompletedAnalysisRuns } from '../analysis/missionAnalysisResultsList';

export default function StudentMissionVisualizationPage() {
  const { missionId } = useParams();
  const access = useMissionVisualizationAccess(missionId);
  const submissionAccess = useMissionSubmissionAccess(missionId);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const key = JSON.stringify([studentId, missionId]);
  const history = useStudentAnalysisStore(state => state.runs[key]);
  const completion = useStudentAnalysisStore(state => state.completions[key]);
  const mission = useStudentMissionDefinition(missionId);
  const readOnly = !['notStarted', 'inProgress'].includes(mission?.status);
  return (
    <section
      aria-label={getStudentMissionDestination(missionId, 'visualization').label}
      className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]"
    >
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {access.run && mission && (
          <MissionReportPanel
            key={`report:${key}:${access.run.sourceSnapshot.datasetId}`}
            storageKey={key}
            datasetId={access.run.sourceSnapshot.datasetId}
            canModify={!readOnly}
          />
        )}
        {access.run && mission ? (
          <MissionDashboardEditor
            key={`${key}:${access.run.sourceSnapshot.datasetId}`}
            studentId={studentId}
            mission={mission}
            run={access.run}
            history={getCompletedAnalysisRuns(history, completion).filter(
              run => run.sourceSnapshot?.datasetId === access.run.sourceSnapshot.datasetId
            )}
            readOnly={readOnly}
          />
        ) : (
          <div
            role="status"
            className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface p-5 text-center text-sm text-muted"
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
        next="submission"
        nextDisabled={!submissionAccess.allowed}
        nextDisabledReason={submissionAccess.reason}
        summary={access.run && !readOnly ? submissionAccess.reason : undefined}
        reserveClassName="h-0"
      />
    </section>
  );
}
