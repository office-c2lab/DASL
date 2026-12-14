import { getDatasetProgress } from '../shared/missionProgress.js';
import { missionSteps } from '../shared/studentMissionData.js';
import { getAnalysisDatasetReadiness } from '../analysis/analysisDatasetReadiness.js';
import { getAnalysisRunReadiness } from '../analysis/missionAnalysisState.js';

export function getDatasetMissionProgress(
  dataset,
  studentId,
  missionId,
  { missionState = {}, analysisState = {}, dashboardState = {}, submissionState = {} } = {}
) {
  let { completedSteps } = getDatasetProgress(dataset, studentId, missionId, missionState);
  if (completedSteps === 3) {
    const key = JSON.stringify([studentId, missionId]);
    const { fingerprint } = getAnalysisDatasetReadiness(
      dataset,
      studentId,
      missionId,
      missionState
    );
    const matches = run =>
      run?.sourceSnapshot?.datasetId === dataset.id &&
      run.sourceSnapshot.versionId === dataset.currentVersionId &&
      run.fingerprint === fingerprint &&
      getAnalysisRunReadiness(run).allowed;
    const hasCompletedRun = (runs = [], completedRunId) =>
      runs.some(run => matches(run) && (run.completedAt || run.id === completedRunId));
    const hasDashboard = saved =>
      saved?.savedAt &&
      saved.runs?.some(
        run =>
          matches(run) &&
          (run.completedAt || run.id === saved.completedRunId) &&
          saved.dashboard?.widgets?.some(widget => widget.runId === run.id)
      );
    if (
      (submissionState.submissions?.[key] ?? []).some(
        submission => submission.submittedAt && hasDashboard(submission.savedDashboard)
      )
    ) {
      completedSteps = 6;
    } else if (hasDashboard(dashboardState.saved?.[key])) {
      completedSteps = 5;
    } else if (
      hasCompletedRun(analysisState.runs?.[key], analysisState.completions?.[key]?.runId)
    ) {
      completedSteps = 4;
    }
  }
  return {
    completedSteps,
    totalSteps: missionSteps.length,
    lastCompletedStep: completedSteps ? missionSteps[completedSteps - 1] : null,
    nextStep: missionSteps[completedSteps] ?? null,
  };
}
