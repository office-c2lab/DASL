import { getCurrentGovernanceReview, isGovernanceReviewComplete } from './missionGovernance.js';
import { getProfilingCompletion } from './missionReviewState.js';
import { missionSteps } from './studentMissionData.js';
import { getMissionDatasetKey } from './missionProfiling.js';

export function getDatasetProgress(
  dataset,
  studentId,
  missionId,
  {
    profilingRuns = {},
    profilingReviews = {},
    profilingDrafts = {},
    qualityIssues = {},
    qualityReviewDrafts = {},
    qualityReviewDraftBank = {},
    governanceReviews = {},
  }
) {
  const key = getMissionDatasetKey(studentId, missionId, dataset.id);
  const profilingComplete = getProfilingCompletion({
    dataset,
    result: profilingRuns[key],
    completed: profilingReviews[key],
    conditions: profilingDrafts[key],
    issues: qualityIssues[key],
    activeDraft: qualityReviewDrafts[key],
    draftBank: qualityReviewDraftBank[key],
  }).complete;
  const governance = getCurrentGovernanceReview(dataset, governanceReviews[key]);
  const governanceComplete = isGovernanceReviewComplete(governance);
  const completedSteps = profilingComplete ? (governanceComplete ? 2 : 1) : 0;
  return {
    completedSteps,
    totalSteps: missionSteps.length,
    nextStep: missionSteps[completedSteps],
  };
}
