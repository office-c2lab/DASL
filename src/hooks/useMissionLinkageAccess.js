import { useAuthStore } from '../stores/useAuthStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import useMissionDatasets from './useMissionDatasets';
import {
  getMissionLinkageSelection,
  getMissionLinkageEntryAccess,
} from '../pages/student/missions/linkage/missionLinkage';
import { getMissionLinkageDatasets } from '../pages/student/missions/linkage/missionLinkageReferences';

export default function useMissionLinkageAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useMissionDatasets(missionId);
  const state = useStudentMissionStore();
  return {
    studentId,
    ...getMissionLinkageEntryAccess(datasets, studentId, missionId, state),
    ...getMissionLinkageSelection(
      getMissionLinkageDatasets(datasets, missionId),
      studentId,
      missionId,
      state
    ),
  };
}
