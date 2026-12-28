import { getMissionAnalysisCompletion } from '../analysis/missionAnalysisState.js';
import { getCurrentPreprocessingSession } from '../preprocessing/missionPreprocessing.js';
import { getProfilingCompletion } from '../profiling/missionReviewState.js';
import { missionSteps } from './missionUiConfig.js';
import { getMissionDatasetKey } from '../profiling/missionProfiling.js';

export const isCompletedMission = mission => ['submitted', 'reviewed'].includes(mission.status);

export function getDatasetProgress(dataset, studentId, missionId, state) {
  const {
    profilingRuns = {},
    profilingReviews = {},
    profilingDrafts = {},
    qualityIssues = {},
    qualityReviewDrafts = {},
    qualityReviewDraftBank = {},
  } = state;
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
  const preprocessing = getCurrentPreprocessingSession(dataset, key, state);
  const preprocessingComplete = Boolean(preprocessing?.completed && !preprocessing.editing);
  const completedSteps = profilingComplete ? (preprocessingComplete ? 2 : 1) : 0;
  return {
    completedSteps,
    totalSteps: 2,
    nextStep: completedSteps < 2 ? missionSteps[completedSteps] : null,
  };
}

export function getMissionPracticeState(
  mission,
  studentId,
  datasets,
  state,
  analysisState = {},
  submissionState = {}
) {
  const submission = submissionState.submissions?.[JSON.stringify([studentId, mission.id])]?.[0];
  const selection = state.datasetSelections?.[studentId]?.[mission.id];
  const selectedId = Array.isArray(selection) ? selection[0] : selection;
  const selected = datasets.find(dataset => dataset.id === selectedId);
  const progress = selected ? getDatasetProgress(selected, studentId, mission.id, state) : null;
  const analysis = getMissionAnalysisCompletion(
    datasets,
    studentId,
    mission.id,
    state,
    analysisState
  );
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);

  return {
    ...mission,
    status: canPractice
      ? submission
        ? 'submitted'
        : selected || analysis
          ? 'inProgress'
          : 'notStarted'
      : mission.status,
    hasSubmission: Boolean(submission),
    submittedAt: submission?.submittedAt ?? mission.submittedAt,
    completedSteps:
      submission || ['submitted', 'reviewed'].includes(mission.status)
        ? missionSteps.length
        : analysis
          ? 3
          : (progress?.completedSteps ?? 0),
    resumeDestination: submission
      ? 'submission'
      : analysis
        ? 'visualization'
        : selected
          ? progress.completedSteps >= 2
            ? 'analysis'
            : progress.completedSteps >= 1
              ? 'preprocessing'
              : 'profiling'
          : 'dataset',
  };
}
