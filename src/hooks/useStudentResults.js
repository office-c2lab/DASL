import useStudentMissions from './useStudentMissions';
import { useAuthStore } from '../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import { getArchivedStudentResults } from '../pages/student/missions/rounds/missionRounds';

export default function useStudentResults() {
  const missions = useStudentMissions();
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const data = useMissionAssignmentsStore(state => state.data);
  const submissions = useStudentSubmissionStore(state => state.submissions);
  return {
    records: [...missions, ...getArchivedStudentResults(data, studentId)],
    studentId,
    data,
    submissions,
  };
}
