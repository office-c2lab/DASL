import { useAuthStore } from '../stores/useAuthStore';
import { useStudentAnalysisStore } from '../stores/useStudentAnalysisStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import { getMissionAnalysisCompletion } from '../pages/student/missions/analysis/missionAnalysisState';
import useMissionDatasets from './useMissionDatasets';

export default function useMissionVisualizationAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useMissionDatasets(missionId);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const run = getMissionAnalysisCompletion(
    datasets,
    studentId,
    missionId,
    missionState,
    analysisState
  );
  return {
    allowed: Boolean(run),
    run,
    reason: run ? '' : '현재 데이터와 조건으로 분석을 실행하고 분석 완료를 눌러 주세요.',
  };
}
