import { useStudentAnalysisStore } from '../stores/useStudentAnalysisStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useDatasetsStore } from '../stores/useDatasetsStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import { studentMissions } from '../pages/student/missions/shared/studentMissionData';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
import { getMissionPracticeState } from '../pages/student/missions/shared/missionProgress';

export default function useStudentMissions() {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useDatasetsStore(state => state.datasets);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const submissions = useStudentSubmissionStore(state => state.submissions);
  return studentMissions.map(mission =>
    getMissionPracticeState(
      mission,
      studentId,
      getMissionDatasets(mission.id, datasets, studentId, missionState.studentDatasets),
      missionState,
      analysisState,
      { submissions }
    )
  );
}
