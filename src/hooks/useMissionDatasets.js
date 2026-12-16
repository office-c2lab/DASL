import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { useDatasetsStore } from '../stores/useDatasetsStore';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
export default function useMissionDatasets(missionId) {
  const view = useStudentPracticeView();
  const mission = useMissionAssignmentsStore(state =>
    state.data.professorMissions?.find(item => item.id === missionId)
  );
  const datasets = useDatasetsStore(state => state.datasets);
  if (view?.missionId === missionId) return view.datasets;
  return getMissionDatasets(missionId, datasets, mission);
}
