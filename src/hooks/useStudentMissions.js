import { useStudentAnalysisStore } from '../stores/useStudentAnalysisStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import {
  getStudentPracticeMission,
  getStudentPracticeDatasets,
} from '../pages/student/missions/shared/studentMissionCatalog';
import { useStudentMissionListQuery } from './useStudentMissionApi';
import { getMissionPracticeState } from '../pages/student/missions/shared/missionProgress';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import {
  getPracticeRoundState,
  getRoundMissionDefinition,
} from '../pages/student/missions/rounds/missionRounds';
import { hasStudentMissionWork } from '../pages/student/missions/shared/practiceCheckpoint';
import { getSavedPracticeFeedback } from '../pages/professor/students/progress/practiceFeedback';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import {
  getMissionCompletedSteps,
  missionSteps,
} from '../pages/student/missions/shared/missionUiConfig';

export default function useStudentMissions() {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const query = useStudentMissionListQuery();
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const data = useMissionAssignmentsStore(state => state.data);
  const view = useStudentPracticeView();
  return (query.data ?? []).map(example => {
    if (view?.missionId === example.id)
      return {
        ...example,
        ...view.archive.mission,
        status: view.archive.review?.content ? 'reviewed' : 'submitted',
        completedSteps: example.totalSteps,
        submittedAt: view.archive.submittedAt,
        readOnlyRound: true,
        roundNumber: view.archive.number,
        feedback: view.archive.review,
      };
    const registered = getStudentPracticeMission(data, example.id, studentId);
    const round = getPracticeRoundState(data, studentId, example.id);
    const mission = getRoundMissionDefinition(example, registered, round);
    const livePractice = getMissionPracticeState(
      mission,
      studentId,
      getStudentPracticeDatasets(data, studentId, registered ?? mission),
      missionState,
      analysisState,
      { submissions }
    );
    const checkpoint = data.studentPracticeSnapshots?.[JSON.stringify([studentId, mission.id])];
    const hasLocalWork = hasStudentMissionWork(
      { missionState, analysisState, submissionState: { submissions } },
      studentId,
      mission.id
    );
    const practice =
      !hasLocalWork && !checkpoint && round.currentNumber === 1
        ? mission
        : checkpoint?.progress && !hasLocalWork
          ? {
              ...mission,
              ...checkpoint.progress,
              completedSteps: getMissionCompletedSteps(
                checkpoint.progress.completedSteps,
                checkpoint.progress.totalSteps
              ),
              totalSteps: missionSteps.length,
            }
          : livePractice;
    const submittedAt =
      submissions[JSON.stringify([studentId, mission.id])]?.[0]?.submittedAt ??
      checkpoint?.progress?.submittedAt ??
      practice.submittedAt;
    const feedback = getSavedPracticeFeedback(data, studentId, mission.id, submittedAt);
    return {
      ...practice,
      status:
        round.currentNumber === 1 &&
        example.status === 'inProgress' &&
        practice.status === 'notStarted'
          ? 'inProgress'
          : practice.status,
      completedSteps:
        round.currentNumber === 1
          ? Math.max(example.completedSteps, practice.completedSteps)
          : practice.completedSteps,
      roundNumber: round.currentNumber,
      ...(feedback ? { status: 'reviewed', submittedAt, feedback } : {}),
    };
  });
}
