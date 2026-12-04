import { isCurrentQualityReview } from './missionReviewState';
import { PROFILING_ANALYSIS_VERSION } from '../../../services/profiling/profilingTypes.js';
import { missionSteps } from './studentMissionData';
import { getMissionDatasetKey } from './missionProfiling';

export function getDatasetProgress(
  dataset,
  studentId,
  missionId,
  { profilingRuns, profilingReviews, qualityIssues = {} }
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
  const completedSteps = profilingComplete ? 1 : 0;
  return { completedSteps, totalSteps: steps.length, nextStep: steps[completedSteps] };
}
