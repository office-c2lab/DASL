import { useMemo } from 'react';
import { useMatch } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { useDatasetsStore } from '../stores/useDatasetsStore';
import { useStudentRoundSelectionStore } from '../stores/useStudentRoundSelectionStore';
import { StudentPracticeViewContext } from '../stores/studentPracticeViewContext';
import {
  getPracticeRoundState,
  getArchivedRoundWork,
} from '../pages/student/missions/rounds/missionRounds';

export default function StudentPracticeViewProvider({ children }) {
  const match = useMatch('/student/missions/:missionId/*');
  const missionId = match?.params.missionId;
  const role = useAuthStore(state => state.role);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const data = useMissionAssignmentsStore(state => state.data);
  const datasets = useDatasetsStore(state => state.datasets);
  const selected = useStudentRoundSelectionStore(
    state => state.selections[JSON.stringify([studentId, missionId])]
  );
  const round = getPracticeRoundState(data, studentId, missionId);
  const archive =
    role === 'student' && !match?.params['*']?.startsWith('rounds')
      ? round.history.find(item => item.number === selected)
      : null;
  const view = useMemo(
    () =>
      archive
        ? {
            readOnly: true,
            studentId,
            missionId,
            archive,
            work: getArchivedRoundWork(archive, studentId, missionId),
            datasets:
              archive.datasets ??
              datasets.filter(
                dataset =>
                  dataset.id === archive.submission.artifacts?.dataset?.id ||
                  dataset.id ===
                    archive.submission.savedDashboard?.runs?.[0]?.sourceSnapshot?.datasetId
              ),
            currentNumber: round.currentNumber,
          }
        : null,
    [archive, datasets, studentId, missionId, round.currentNumber]
  );
  return <StudentPracticeViewContext value={view}>{children}</StudentPracticeViewContext>;
}
