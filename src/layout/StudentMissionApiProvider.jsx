import { useMatch } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import {
  useStudentMissionListQuery,
  useStudentMissionQuery,
  useStudentMissionDatasetsQuery,
} from '../hooks/useStudentMissionApi';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import { StudentMissionApiContext } from '../stores/studentMissionApiContext';
import StudentMissionQueryState from '../pages/student/missions/shared/StudentMissionQueryState';
import { missionSteps } from '../pages/student/missions/shared/studentMissionData';

export default function StudentMissionApiProvider({ children }) {
  const match = useMatch('/student/missions/:missionId/*');
  const role = useAuthStore(state => state.role);
  const view = useStudentPracticeView();
  const missionId = match?.params.missionId;
  const stage = match?.params['*'];
  const enabled = Boolean(
    role === 'student' && missionId && stage && !stage.startsWith('rounds') && !view?.readOnly
  );
  const list = useStudentMissionListQuery({ enabled });
  const detail = useStudentMissionQuery(missionId, { enabled });
  const datasets = useStudentMissionDatasetsQuery(missionId, { enabled });
  if (!enabled) return children;
  const failed = [detail, datasets, list].find(query => query.isError);
  const pending = [detail, datasets, list].find(query => query.isPending);
  if (failed || pending)
    return (
      <div className="min-h-dvh bg-background pt-12">
        <StudentMissionQueryState query={failed ?? pending} back />
      </div>
    );
  const summary = list.data.find(mission => mission.id === missionId);
  return (
    <StudentMissionApiContext
      value={{
        mission: {
          status: 'notStarted',
          completedSteps: 0,
          totalSteps: missionSteps.length,
          ...summary,
          ...detail.data,
          datasetIds: datasets.data.map(dataset => dataset.id),
        },
        datasets: datasets.data,
      }}
    >
      {children}
    </StudentMissionApiContext>
  );
}
