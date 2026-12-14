import { useDatasetsStore } from '../stores/useDatasetsStore';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
export default function useMissionDatasets(missionId) {
  return getMissionDatasets(
    missionId,
    useDatasetsStore(state => state.datasets)
  );
}
