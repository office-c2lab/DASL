import { useAuthStore } from '../stores/useAuthStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import useMissionDatasets from './useMissionDatasets';
import { getAnalysisDatasetReadiness } from '../pages/student/missions/analysis/analysisDatasetReadiness';
import { getSelectedMissionDataset } from '../pages/student/missions/dataset/studentMissionDatasetData';

export default function useMissionAnalysisAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useMissionDatasets(missionId);
  const state = useStudentMissionStore();
  const dataset = getSelectedMissionDataset(datasets, studentId, missionId, state);
  const allowed = Boolean(
    dataset && getAnalysisDatasetReadiness(dataset, studentId, missionId, state).allowed
  );
  return {
    allowed,
    dataset,
    reason: allowed
      ? ''
      : dataset
        ? '선택한 데이터셋의 전처리를 완료해 주세요.'
        : '데이터 선택에서 실습에 사용할 데이터셋을 먼저 선택해 주세요.',
  };
}
