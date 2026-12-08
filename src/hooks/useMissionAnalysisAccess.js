import { useAuthStore } from '../stores/useAuthStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import useMissionDatasets from './useMissionDatasets';
import { getLinkageDatasetReadiness } from '../pages/student/missions/linkage/missionLinkage';

export default function useMissionAnalysisAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useMissionDatasets(missionId);
  const state = useStudentMissionStore();
  const allowed = datasets.some(
    dataset => getLinkageDatasetReadiness(dataset, studentId, missionId, state).allowed
  );
  return { allowed, reason: allowed ? '' : '분석할 데이터셋의 전처리를 완료해 주세요.' };
}
