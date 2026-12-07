import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import useMissionPreprocessingAccess from './useMissionPreprocessingAccess';
import { getDatasetProgress } from '../pages/student/missions/missionProgress';

export default function useMissionLinkageAccess(missionId) {
  const access = useMissionPreprocessingAccess(missionId);
  const state = useStudentMissionStore();
  const allowed = Boolean(
    access.dataset &&
    getDatasetProgress(access.dataset, access.studentId, missionId, state).completedSteps >= 3
  );
  return {
    ...access,
    allowed,
    reason: !access.allowed ? access.reason : allowed ? '' : '전처리 결과를 저장해 주세요.',
  };
}
