import { getCurrentGovernanceReview, getGovernanceReadiness } from './missionGovernance.js';
import { isCurrentQualityReview } from './missionReviewState.js';
import { PROFILING_ANALYSIS_VERSION } from '../../../services/profiling/profilingTypes.js';
import { missionSteps } from './studentMissionData.js';
import { getMissionDatasetKey } from './missionProfiling.js';

export function getDatasetProgress(
  dataset,
  studentId,
  missionId,
  { profilingRuns, profilingReviews, qualityIssues = {}, governanceReviews = {} }
) {
  const key = getMissionDatasetKey(studentId, missionId, dataset.id);
  const run = profilingRuns[key];
  const profilingComplete = Boolean(
    run?.scope === 'full' &&
    run.analysisVersion === PROFILING_ANALYSIS_VERSION &&
    run.id &&
    run.versionId === dataset.currentVersionId &&
    profilingReviews[key]?.runId === run.id &&
    qualityIssues[key]?.some(issue => isCurrentQualityReview(issue, run))
  );
  const steps = missionSteps;
  const governance = getCurrentGovernanceReview(dataset, governanceReviews[key]);
  const governanceComplete = Boolean(
    governance?.completed && getGovernanceReadiness(governance).canComplete
  );
  const completedSteps = profilingComplete ? (governanceComplete ? 2 : 1) : 0;
  return { completedSteps, totalSteps: steps.length, nextStep: steps[completedSteps] };
}
