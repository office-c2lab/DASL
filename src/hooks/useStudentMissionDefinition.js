import { useAuthStore } from '../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { studentMissions } from '../pages/student/missions/shared/studentMissionData';
import { getStudentPracticeMission } from '../pages/student/missions/shared/studentMissionCatalog';
import {
  getPracticeRoundState,
  getRoundMissionDefinition,
} from '../pages/student/missions/rounds/missionRounds';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';

export default function useStudentMissionDefinition(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );

  const data = useMissionAssignmentsStore(state => state.data);
  const view = useStudentPracticeView();

  if (!missionId) {
    return null;
  }

  if (view?.archive && view.missionId === missionId) {
    return {
      ...view.archive.mission,
      status: view.archive.review?.content ? 'reviewed' : 'submitted',
      completedSteps: 6,
      totalSteps: 6,
      submittedAt: view.archive.submittedAt,
      readOnlyRound: true,
      roundNumber: view.archive.number,
    };
  }

  return getRoundMissionDefinition(
    studentMissions.find(item => item.id === missionId),
    getStudentPracticeMission(data, missionId),
    getPracticeRoundState(data, studentId, missionId)
  );
}
