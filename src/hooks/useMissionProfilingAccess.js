import { useAuthStore } from '../stores/useAuthStore';
import { getSelectedDatasetIds, useStudentMissionStore } from '../stores/useStudentMissionStore';
import useMissionDatasets from './useMissionDatasets';
import { studentSourcePendingMessage } from '../pages/student/missions/shared/studentApiData';

export default function useMissionProfilingAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const selection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[missionId]
  );
  const datasets = useMissionDatasets(missionId);
  const dataset = datasets.find(
    item => item.active && getSelectedDatasetIds(selection).includes(item.id)
  );
  return {
    studentId,
    dataset,
    allowed: Boolean(dataset && !dataset.remote),
    reason: dataset?.remote
      ? studentSourcePendingMessage
      : dataset
        ? ''
        : '실습에 사용할 데이터셋을 먼저 선택해 주세요.',
  };
}
