import { useMatch } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import {
  useStudentMissionListQuery,
  useStudentMissionQuery,
  useStudentMissionDatasetsQuery,
  useStudentDatasetRows,
} from '../hooks/useStudentMissionApi';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import { StudentMissionApiContext } from '../stores/studentMissionApiContext';
import StudentMissionQueryState from '../pages/student/missions/shared/StudentMissionQueryState';
import { missionSteps } from '../pages/student/missions/shared/missionUiConfig';
import { getSelectedDatasetIds, useStudentMissionStore } from '../stores/useStudentMissionStore';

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
  const studentId = useAuthStore(state => state.profile.userId);
  const selection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[missionId]
  );
  const selected = datasets.data?.find(dataset =>
    getSelectedDatasetIds(selection).includes(dataset.id)
  );
  const needsRows = Boolean(
    enabled && selected?.remote && !['overview', 'dataset'].includes(stage)
  );
  const source = useStudentDatasetRows(selected?.id, { enabled: needsRows });
  if (!enabled) return children;
  const failed = [detail, datasets, list].find(query => query.isError);
  const pending = [detail, datasets, list].find(query => query.isPending);
  if (failed || pending)
    return (
      <div className="min-h-dvh bg-background pt-12">
        <StudentMissionQueryState query={failed ?? pending} back />
      </div>
    );
  if (needsRows && (source.isPending || source.isError))
    return (
      <div className="min-h-dvh bg-background pt-12">
        <StudentMissionQueryState
          query={source}
          loadingMessage="선택한 데이터셋의 전체 행을 불러오고 있습니다."
          back
        />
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
        datasets: datasets.data.map(dataset =>
          dataset.id === selected?.id && source.data
            ? {
                ...dataset,
                versions: [source.data.version],
                currentVersionId: source.data.version.id,
              }
            : dataset
        ),
      }}
    >
      {children}
    </StudentMissionApiContext>
  );
}
