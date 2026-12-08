import { useAuthStore } from '../stores/useAuthStore';
import { getSelectedDatasetIds, useStudentMissionStore } from '../stores/useStudentMissionStore';
import { getMissionDatasetKey } from '../pages/student/missions/profiling/missionProfiling';
import { getGovernanceAccess } from '../pages/student/missions/governance/missionGovernance';
import useMissionDatasets from './useMissionDatasets';

export default function useMissionGovernanceAccess(missionId) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const selection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[missionId]
  );
  const datasets = useMissionDatasets(missionId);
  const dataset = datasets.find(item => getSelectedDatasetIds(selection).includes(item.id));
  const key = dataset ? getMissionDatasetKey(studentId, missionId, dataset.id) : '';
  const result = useStudentMissionStore(state => state.profilingRuns[key]);
  const conditions = useStudentMissionStore(state => state.profilingDrafts[key]);
  const issues = useStudentMissionStore(state => state.qualityIssues[key]);
  const completed = useStudentMissionStore(state => state.profilingReviews[key]);
  const activeDraft = useStudentMissionStore(state => state.qualityReviewDrafts[key]);
  const draftBank = useStudentMissionStore(state => state.qualityReviewDraftBank[key]);
  return getGovernanceAccess({
    dataset,
    result,
    conditions,
    issues,
    completed,
    activeDraft,
    draftBank,
  });
}
