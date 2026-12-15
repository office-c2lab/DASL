import { useStudentAnalysisStore } from '../stores/useStudentAnalysisStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useDatasetsStore } from '../stores/useDatasetsStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import { studentMissions } from '../pages/student/missions/shared/studentMissionData';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
import { getMissionPracticeState } from '../pages/student/missions/shared/missionProgress';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { resolveStudentMissionContent } from '../pages/student/missions/shared/missionObjectives';
import { hasStudentMissionWork } from '../pages/student/missions/shared/practiceCheckpoint';
import { getSavedPracticeFeedback } from '../pages/professor/students/progress/practiceFeedback';

export default function useStudentMissions() {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useDatasetsStore(state => state.datasets);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const data = useMissionAssignmentsStore(state => state.data);
  return studentMissions.map(example => {
    const registered = data.professorMissions?.find(item => item.id === example.id);
    const mission = resolveStudentMissionContent(example, registered);
    const livePractice = getMissionPracticeState(
      mission,
      studentId,
      getMissionDatasets(mission.id, datasets, registered),
      missionState,
      analysisState,
      { submissions }
    );
    const checkpoint = data.studentPracticeSnapshots?.[JSON.stringify([studentId, mission.id])];
    const practice =
      checkpoint?.progress &&
      !hasStudentMissionWork(
        { missionState, analysisState, submissionState: { submissions } },
        studentId,
        mission.id
      )
        ? { ...mission, ...checkpoint.progress }
        : livePractice;
    const submittedAt =
      submissions[JSON.stringify([studentId, mission.id])]?.[0]?.submittedAt ??
      checkpoint?.progress?.submittedAt ??
      practice.submittedAt;
    const feedback = getSavedPracticeFeedback(data, studentId, mission.id, submittedAt);
    return feedback ? { ...practice, status: 'reviewed', submittedAt, feedback } : practice;
  });
}
