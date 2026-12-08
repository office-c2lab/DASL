import { useDatasetsStore } from '../stores/useDatasetsStore';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
import { useAuthStore } from '../stores/useAuthStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';

export default function useMissionDatasets(missionId) {
  const datasets = useDatasetsStore(state => state.datasets);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const generated = useStudentMissionStore(state => state.studentDatasets);
  return getMissionDatasets(missionId, datasets, studentId, generated);
}
