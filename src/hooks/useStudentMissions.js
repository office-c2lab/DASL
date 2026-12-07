import { useAuthStore } from '../stores/useAuthStore';
import { useDatasetsStore } from '../stores/useDatasetsStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import { studentMissions } from '../pages/student/missions/studentMissionData';
import { getMissionDatasets } from '../pages/student/missions/studentMissionDatasetData';
import { getMissionPracticeState } from '../pages/student/missions/missionProgress';

export default function useStudentMissions() {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useDatasetsStore(state => state.datasets);
  const missionState = useStudentMissionStore();
  return studentMissions.map(mission =>
    getMissionPracticeState(
      mission,
      studentId,
      getMissionDatasets(mission.id, datasets),
      missionState
    )
  );
}
