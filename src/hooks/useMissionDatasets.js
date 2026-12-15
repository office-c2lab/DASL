import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { useDatasetsStore } from '../stores/useDatasetsStore';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
export default function useMissionDatasets(missionId) {
  const mission = useMissionAssignmentsStore(state =>
    state.data.professorMissions?.find(item => item.id === missionId)
  );
  return getMissionDatasets(
    missionId,
    useDatasetsStore(state => state.datasets),
    mission
  );
}
