import { useDatasetsStore } from '../stores/useDatasetsStore';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';

export default function useMissionDatasets(missionId) {
  const datasets = useDatasetsStore(state => state.datasets);
  return getMissionDatasets(missionId, datasets);
}
