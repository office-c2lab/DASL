import { missionSteps } from '../pages/student/missions/shared/missionUiConfig';
import { useAuthStore } from '../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { getStudentPracticeMission } from '../pages/student/missions/shared/studentMissionCatalog';
import {
  getPracticeRoundState,
  getRoundMissionDefinition,
} from '../pages/student/missions/rounds/missionRounds';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import { useStudentMissionApiContext } from '../stores/studentMissionApiContext';

export default function useStudentMissionDefinition(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );

  const data = useMissionAssignmentsStore(state => state.data);
  const view = useStudentPracticeView();
  const remote = useStudentMissionApiContext();

  if (!missionId) {
    return null;
  }

  if (view?.archive && view.missionId === missionId) {
    return {
      ...view.archive.mission,
      overview:
        view.archive.mission.overview ??
        getStudentPracticeMission(data, missionId, studentId)?.overview,
      status: view.archive.review?.content ? 'reviewed' : 'submitted',
      completedSteps: missionSteps.length,
      totalSteps: missionSteps.length,
      submittedAt: view.archive.submittedAt,
      readOnlyRound: true,
      roundNumber: view.archive.number,
    };
  }

  return getRoundMissionDefinition(
    remote?.mission.id === missionId ? remote.mission : null,
    getStudentPracticeMission(data, missionId, studentId),
    getPracticeRoundState(data, studentId, missionId)
  );
}
