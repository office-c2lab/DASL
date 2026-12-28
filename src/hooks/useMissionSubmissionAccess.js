import { useAuthStore } from '../stores/useAuthStore';
import { useStudentDashboardStore } from '../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import useMissionVisualizationAccess from './useMissionVisualizationAccess';
import {
  getMissionReportState,
  getSubmissionEntryAccess,
} from '../pages/student/missions/submission/missionSubmission';
import useMissionProfilingAccess from './useMissionProfilingAccess';

export default function useMissionSubmissionAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const key = JSON.stringify([studentId, missionId]);
  const savedDashboard = useStudentDashboardStore(state => state.saved[key]);
  const submissionState = useStudentSubmissionStore();
  const { dataset } = useMissionProfilingAccess(missionId);
  const { submitted, report } = getMissionReportState(submissionState, key, dataset?.id);
  const { run } = useMissionVisualizationAccess(missionId);
  return {
    ...getSubmissionEntryAccess({ savedDashboard, completedRun: run, submitted, report }),
    dataset,
  };
}
