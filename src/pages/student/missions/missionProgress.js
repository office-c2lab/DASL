import { missionSteps } from './studentMissionData';
import { getMissionDatasetKey } from './missionProfiling';

export function getDatasetProgress(
  dataset,
  studentId,
  missionId,
  { profilingRuns, profilingReviews }
) {
  const key = getMissionDatasetKey(studentId, missionId, dataset.id);
  const run = profilingRuns[key];
  const profilingComplete = Boolean(
    run?.scope === 'full' &&
    run.id &&
    run.versionId === dataset.currentVersionId &&
    profilingReviews[key]?.runId === run.id
  );
  const steps = missionSteps;
  const completedSteps = profilingComplete ? 1 : 0;
  return { completedSteps, totalSteps: steps.length, nextStep: steps[completedSteps] };
}
