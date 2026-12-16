import { useAuthStore } from '../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { studentMissions } from '../pages/student/missions/shared/studentMissionData';
import {
  getPracticeRoundState,
  getRoundMissionDefinition,
} from '../pages/student/missions/rounds/missionRounds';

export default function useStudentMissionDefinition(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const data = useMissionAssignmentsStore(state => state.data);
  return getRoundMissionDefinition(
    studentMissions.find(item => item.id === missionId),
    data.professorMissions?.find(item => item.id === missionId),
    getPracticeRoundState(data, studentId, missionId)
  );
}
