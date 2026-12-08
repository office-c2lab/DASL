import { useAuthStore } from '../stores/useAuthStore';
import { getSelectedDatasetIds, useStudentMissionStore } from '../stores/useStudentMissionStore';
import useMissionDatasets from './useMissionDatasets';
import { getDatasetProgress } from '../pages/student/missions/shared/missionProgress';

export default function useMissionPreprocessingAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const state = useStudentMissionStore();
  const datasets = useMissionDatasets(missionId);
  const dataset = datasets.find(item =>
    getSelectedDatasetIds(state.datasetSelections[studentId]?.[missionId]).includes(item.id)
  );
  const allowed = Boolean(
    dataset && getDatasetProgress(dataset, studentId, missionId, state).completedSteps >= 2
  );
  return {
    allowed,
    dataset,
    studentId,
    reason: !dataset
      ? '실습에 사용할 데이터셋을 먼저 선택해 주세요.'
      : allowed
        ? ''
        : '데이터 프로파일링과 보안 및 거버넌스 검토를 먼저 완료해 주세요.',
  };
}
