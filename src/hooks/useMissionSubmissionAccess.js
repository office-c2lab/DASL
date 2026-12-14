import { useAuthStore } from '../stores/useAuthStore';
import { useStudentDashboardStore } from '../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import useMissionVisualizationAccess from './useMissionVisualizationAccess';
import { getSubmissionEntryAccess } from '../pages/student/missions/submission/missionSubmission';
import useMissionProfilingAccess from './useMissionProfilingAccess';
import { dashboardUsesDataset } from '../pages/student/missions/visualization/missionDashboard';

export default function useMissionSubmissionAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const key = JSON.stringify([studentId, missionId]);
  const savedDashboard = useStudentDashboardStore(state => state.saved[key]);
  const submissions = useStudentSubmissionStore(state => state.submissions[key]);
  const { dataset } = useMissionProfilingAccess(missionId);
  const submitted = submissions?.find(item =>
    dashboardUsesDataset(item.savedDashboard, dataset?.id)
  );
  const { run } = useMissionVisualizationAccess(missionId);
  return { ...getSubmissionEntryAccess({ savedDashboard, completedRun: run, submitted }), dataset };
}
