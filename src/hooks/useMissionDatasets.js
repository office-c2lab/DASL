import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { useDatasetsStore } from '../stores/useDatasetsStore';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import { useStudentMissionApiContext } from '../stores/studentMissionApiContext';
export default function useMissionDatasets(missionId) {
  const view = useStudentPracticeView();
  const remote = useStudentMissionApiContext();
  const mission = useMissionAssignmentsStore(state =>
    state.data.professorMissions?.find(item => item.id === missionId)
  );
  const datasets = useDatasetsStore(state => state.datasets);
  if (view?.missionId === missionId) return view.datasets;
  if (remote?.mission.id === missionId) return remote.datasets;
  return getMissionDatasets(missionId, datasets, mission);
}
