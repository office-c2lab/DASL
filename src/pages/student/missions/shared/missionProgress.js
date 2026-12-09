import { getMissionAnalysisCompletion } from '../analysis/missionAnalysisState.js';
import { getMissionLinkageCompletion } from '../linkage/missionLinkageState.js';
import { getCurrentPreprocessingSession } from '../preprocessing/missionPreprocessing.js';
import {
  getCurrentGovernanceReview,
  isGovernanceReviewComplete,
} from '../governance/missionGovernance.js';
import { getProfilingCompletion } from '../profiling/missionReviewState.js';
import { missionSteps } from './studentMissionData.js';
import { getMissionDatasetKey } from '../profiling/missionProfiling.js';

export const isCompletedMission = mission => ['submitted', 'reviewed'].includes(mission.status);
export const getMissionListSection = mission =>
  mission.status === 'reviewed'
    ? 'feedback'
    : mission.status === 'submitted'
      ? 'results'
      : 'missions';

export function getDatasetProgress(dataset, studentId, missionId, state) {
  const {
    profilingRuns = {},
    profilingReviews = {},
    profilingDrafts = {},
    qualityIssues = {},
    qualityReviewDrafts = {},
    qualityReviewDraftBank = {},
    governanceReviews = {},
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
  const governance = getCurrentGovernanceReview(dataset, governanceReviews[key]);
  const governanceComplete = isGovernanceReviewComplete(governance);
  const preprocessing = getCurrentPreprocessingSession(dataset, key, state);
  const preprocessingComplete = Boolean(preprocessing?.completed && !preprocessing.editing);
  const completedSteps = profilingComplete
    ? governanceComplete
      ? preprocessingComplete
        ? 3
        : 2
      : 1
    : 0;
  return {
    completedSteps,
    totalSteps: 3,
    nextStep: completedSteps < 3 ? missionSteps[completedSteps] : null,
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
  const linkage = getMissionLinkageCompletion(datasets, studentId, mission.id, state);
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
        : selected || analysis || linkage
          ? 'inProgress'
          : 'notStarted'
      : mission.status,
    hasSubmission: Boolean(submission),
    submittedAt: submission?.submittedAt ?? mission.submittedAt,
    completedSteps:
      submission || ['submitted', 'reviewed'].includes(mission.status)
        ? missionSteps.length
        : analysis
          ? 5
          : linkage
            ? 4
            : (progress?.completedSteps ?? 0),
    resumeDestination: submission
      ? 'submission'
      : analysis
        ? 'visualization'
        : linkage
          ? 'linkageSettings'
          : selected
            ? progress.completedSteps >= 3
              ? 'linkage'
              : progress.completedSteps >= 2
                ? 'preprocessing'
                : progress.completedSteps > 0
                  ? 'governance'
                  : 'profiling'
            : 'dataset',
  };
}
