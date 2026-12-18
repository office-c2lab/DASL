import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import { useStudentMissionApiContext } from '../stores/studentMissionApiContext';
export default function useMissionDatasets(missionId) {
  const view = useStudentPracticeView();
  const remote = useStudentMissionApiContext();
  if (view?.missionId === missionId) return view.datasets;
  if (remote?.mission.id === missionId) return remote.datasets;
  return [];
}
